"""Baut das statische MethodLab-Paket für Vorschau oder GitHub Pages.

Aufruf: python tools/build_teaching_hub.py
Ausgabe: outputs/teaching-hub/ (ignoriert).
--public erzeugt outputs/teaching-hub-public/ für den Pages-Workflow.
Dieser Build führt selbst keine Veröffentlichung aus.
"""
from pathlib import Path
from html import escape
from urllib.parse import urlparse
import json
import re
import shutil
import argparse
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]


def validate_link(href):
    if not (href.startswith('./') or urlparse(href).scheme == 'https'):
        raise ValueError(f'Unerwartetes Linkziel: {href}')
    return escape(href, quote=True)


def card(item):
    e = escape
    secondary = ''
    if item.get('secondary_href'):
        secondary = f'<a href="{validate_link(item["secondary_href"])}">{e(item["secondary_action"])}</a>'
    draft = ' draft' if item['status'] == 'Entwurf' else ''
    areas = item['areas']
    if not areas or not set(areas) <= {'deutschland', 'vergleich'}:
        raise ValueError(f"Ungültiges Fachgebiet im Katalog: {item['id']}")
    return f'''<article class="card" data-kind="{e(item['kind'])}" data-areas="{e(' '.join(areas))}" id="app-{e(item['id'])}">
  <div class="card-top"><span>{e(item['format'])}</span><span class="status{draft}">{e(item['status'])}</span></div>
  <p class="topic">{e(item['topic'])}</p><h3>{e(item['title'])}</h3>
  <p>{e(item['description'])}</p><p class="use">{e(item['use'])}</p>
  <div class="card-actions"><a href="{validate_link(item['href'])}">{e(item['action'])} →</a>{secondary}</div>
</article>'''


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--public', action='store_true', help='Das öffentliche GitHub-Pages-Paket erzeugen.')
    args = parser.parse_args()
    output = ROOT / ('outputs/teaching-hub-public' if args.public else 'outputs/teaching-hub')
    catalog = json.loads((ROOT / 'hub/catalog.json').read_text(encoding='utf-8'))
    ids = [item['id'] for item in catalog]
    if len(ids) != len(set(ids)):
        raise ValueError('Doppelte Katalog-ID.')
    required_apps = {'spatial-models': ROOT / 'spatial-models-demo/site',
                     'wahlsystemlabor': ROOT / 'wahlsystemlabor/site',
                     'cordon-dilemma': ROOT / 'cordon-dilemma/site',
                     'afd-ost-west': ROOT / 'afd-ost-west/site',
                     'bundestag-scrollytelling': ROOT / 'bundestag-scrollytelling/site',
                     'umfragelabor': ROOT / 'umfragelabor/site'}
    for name, source in required_apps.items():
        if not (source / 'index.html').is_file():
            raise FileNotFoundError(f'App-Quelle fehlt: {source}. Siehe hub/README.md.')
    output.mkdir(parents=True, exist_ok=True)
    shutil.copytree(ROOT / 'hub/site', output, dirs_exist_ok=True)
    source = (ROOT / 'hub/site/index.html').read_text(encoding='utf-8')
    content = '<!-- catalog:start -->\n' + '\n'.join(card(item) for item in catalog) + '\n<!-- catalog:end -->'
    source, count = re.subn(r'<!-- catalog:start -->.*?<!-- catalog:end -->', lambda _: content, source, flags=re.S)
    if count != 1:
        raise ValueError('Katalog-Markierung fehlt oder ist mehrfach vorhanden.')
    (output / 'index.html').write_text(source, encoding='utf-8')
    for name, app in required_apps.items():
        shutil.copytree(app, output / name, dirs_exist_ok=True)
    # Die gepackte App liegt eine Ebene höher als die lokale site/-Quelle.
    for name in ('cordon-dilemma', 'afd-ost-west'):
        app_dir = output / name
        index = app_dir / 'index.html'
        html = index.read_text(encoding='utf-8')
        download_link = 'href="../tools/export_study.R"'
        if download_link not in html:
            raise ValueError(f'Erwarteter R-Download fehlt in {name}.')
        html = html.replace(download_link, 'href="./export_study.R"')
        home = '../' if args.public else '../methodlab-entwurf.html'
        html = html.replace('class="wordmark" href="#main"', f'class="wordmark" href="{home}"')
        index.write_text(html, encoding='utf-8')
        shutil.copyfile(ROOT / name / 'tools/export_study.R', app_dir / 'export_study.R')
    (output / '.nojekyll').write_text('', encoding='utf-8')
    if not args.public:
        lab = ROOT / 'wahlsystemlabor'
        subprocess.run(['node', 'scripts/build-standalone.mjs'], cwd=lab, check=True)
        shutil.copyfile(lab / 'outputs/wahlsystemlabor-entwurf.html', output / 'wahlsystemlabor/entwurf.html')
        offline = source.replace('href="./wahlsystemlabor/"', 'href="./wahlsystemlabor/entwurf.html"')
        offline = offline.replace('href="./umfragelabor/"', 'href="./umfragelabor/index.html"')
        offline = offline.replace('href="./bundestag-scrollytelling/"', 'href="./bundestag-scrollytelling/index.html"')
        offline = offline.replace('href="./spatial-models/"', 'href="./spatial-models/index.html"')
        subprocess.run([sys.executable, 'tools/build_standalone.py'], cwd=ROOT / 'cordon-dilemma', check=True)
        shutil.copyfile(ROOT / 'cordon-dilemma/brandmauer-entwurf.html', output / 'cordon-dilemma/entwurf.html')
        offline = offline.replace('href="./cordon-dilemma/"', 'href="./cordon-dilemma/entwurf.html"')
        offline = offline.replace('href="./afd-ost-west/"', 'href="./afd-ost-west/index.html"')
        offline = offline.replace('class="wordmark" href="./"', 'class="wordmark" href="./methodlab-entwurf.html"')
        (output / 'methodlab-entwurf.html').write_text(offline, encoding='utf-8')
    print(f'{len(catalog)} Angebote: {output}')


if __name__ == '__main__':
    main()
