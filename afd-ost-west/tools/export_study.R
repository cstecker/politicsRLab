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
dest <- file.path(app_dir, "site/study-data.js")
dir.create(dirname(dest), recursive = TRUE, showWarnings = FALSE)
json <- jsonlite::toJSON(result, auto_unbox = TRUE, pretty = TRUE, digits = 12, null = "null")
writeBin(charToRaw(enc2utf8(paste0("window.AFD_STUDY = ", json, ";\n"))), dest)
message("Nur Aggregate exportiert: ", dest)
