# Keine Rohdatenkopie im Lehrprojekt: nur geprüfte Aggregate übernehmen.
# Rscript afd-ost-west/tools/export_study.R <Surveys-Studienordner> [--recompute]
args <- commandArgs(trailingOnly = TRUE)
if (length(args) < 1L) stop("Pfad zum Surveys-Studienordner angeben.")
study_dir <- normalizePath(args[[1]], winslash = "/", mustWork = TRUE)
script_arg <- grep("^--file=", commandArgs(), value = TRUE)[[1]]
app_dir <- dirname(dirname(normalizePath(sub("^--file=", "", script_arg), winslash = "/")))
if ("--recompute" %in% args) {
  source(file.path(study_dir, "scripts/analyse_pesthy.R"))
  analyse_pesthy(study_dir)
}
result <- jsonlite::read_json(file.path(study_dir, "output/story_aggregates.json"), simplifyVector = FALSE)
stopifnot(result$meta$source_md5 == "3972e80cecc842933fc157ae63590d83")
allowed <- c("meta", "prevalence", "distributions", "ames", "predictions", "differences", "vote", "flow", "sensitivity", "weights")
stopifnot(setequal(names(result), allowed))
result$meta$zotero_key <- NULL

# Bei jedem Index bilden nur Fälle mit gültiger Kategorie und Gewicht den Nenner.
# Für einen 0/1-Indikator ist die gewichtete Varianz vor n-Korrektur p * (1-p).
distributions <- dplyr::bind_rows(result$distributions)
result$pooled <- distributions |>
  dplyr::filter(measure %in% c("populism", "nativism")) |>
  dplyr::summarise(estimate = weighted.mean(estimate, weighted_base),
                   n = sum(n), .by = c(measure, level)) |>
  dplyr::mutate(region = "Gesamt", se = sqrt(estimate * (1 - estimate) / (n - 1)),
                lower = estimate - qt(.975, n - 1) * se,
                upper = estimate + qt(.975, n - 1) * se)

coefficients <- read.csv(file.path(study_dir, "output/coefficients.csv"))
result$coefficients <- coefficients |>
  dplyr::filter(term %in% c("pop_g_r", "nat_g1_r")) |>
  dplyr::transmute(region, model, measure = ifelse(term == "pop_g_r", "populism", "nativism"),
                   estimate, se, n)
stopifnot(nrow(result$pooled) == 10L, nrow(result$coefficients) == 8L)
dest <- file.path(app_dir, "site/study-data.js")
dir.create(dirname(dest), recursive = TRUE, showWarnings = FALSE)
json <- jsonlite::toJSON(result, auto_unbox = TRUE, pretty = TRUE, digits = 12, null = "null")
writeBin(charToRaw(enc2utf8(paste0("window.AFD_STUDY = ", json, ";\n"))), dest)
message("Nur Aggregate exportiert: ", dest)
