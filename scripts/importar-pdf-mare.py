"""
Converte as tábuas em PDF da Marinha (CHM, uma estação por arquivo) e junta o
ano a data/mare/<estação>.json, sem apagar os outros anos.

    python scripts/importar-pdf-mare.py pasta-ou-arquivo.pdf [...]           confere e grava
    python scripts/importar-pdf-mare.py --conferir pasta-ou-arquivo.pdf      só confere

Requer o `pdftotext` (poppler). Um PDF só é gravado se passar em tudo: todos os
dias do ano, dia da semana correto, horários em ordem e estação reconhecida
pelas coordenadas (e com nível médio compatível com o já importado).
"""
import datetime as dt
import json
import pathlib
import re
import subprocess
import sys

MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho',
         'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']
SEMANA = ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB', 'DOM']
DATA = pathlib.Path(__file__).resolve().parent.parent / 'data' / 'mare'


def graus(texto):
    """"27° 35'.3 S" -> -27.588"""
    m = re.match(r"(\d+)\s*°\s*(\d+)\s*['’]?\s*(?:[.,](\d+))?\s*['’]?\s*([NSEWO])", texto)
    if not m:
        raise ValueError(f'coordenada não reconhecida: {texto!r}')
    valor = int(m[1]) + float(f'{m[2]}.{m[3] or 0}') / 60
    return -valor if m[4] in 'SWO' else valor


def ler_pdf(caminho):
    texto = subprocess.run(['pdftotext', '-raw', '-enc', 'UTF-8', str(caminho), '-'],
                           check=True, capture_output=True).stdout.decode('utf-8')
    cab = re.search(r'^(.+?)\s*-\s*(20\d\d)\s*$', texto, re.M)
    lat = re.search(r'Latitude\s+(.+?)\s+Longitude', texto)
    lon = re.search(r'Longitude\s+(.+?)\s+Fuso\s+([-+]?\d+[.,]\d)', texto)
    nivel = re.search(r'N[ií]vel M[ée]dio\s+(-?\d+[.,]\d+)', texto)
    if not (cab and lat and lon and nivel):
        raise ValueError('cabeçalho não reconhecido')
    ano = int(cab[2])

    eventos, dias, mes, dia = [], set(), None, None
    # O número da página abre ou fecha cada folha; com 2 dígitos pareceria um dia.
    corpo = re.sub(r'(^|\f)\s*\d{1,3}\s*\n', r'\1\n', texto)
    corpo = re.sub(r'(Original\s*\n)\d{1,3}\s*(?=\f|$)', r'\1', corpo)
    for linha in (l.strip() for l in corpo.splitlines()):
        if linha in MESES:
            mes, dia = MESES.index(linha) + 1, None
        elif mes and re.fullmatch(r'\d{2}', linha):
            dia = dt.date(ano, mes, int(linha))
            if dia in dias:
                raise ValueError(f'dia repetido: {dia}')
            dias.add(dia)
        elif linha in SEMANA:
            if dia is None or SEMANA[dia.weekday()] != linha:
                raise ValueError(f'dia da semana não confere: {dia} {linha}')
        elif m := re.fullmatch(r'([01]\d|2[0-3])([0-5]\d)\s+(-?\d+[.,]\d{2})', linha):
            if dia is None:
                raise ValueError(f'maré sem dia: {linha}')
            altura = float(m[3].replace(',', '.')) + 0.0  # "-0,00" vira 0
            eventos.append({'dt': f'{dia}T{m[1]}:{m[2]}:00', 'height_m': altura or 0})
        elif mes and re.fullmatch(r'[\d\s.,-]+', linha) and not re.fullmatch(r'\d{1,3}', linha):
            raise ValueError(f'linha numérica não reconhecida: {linha!r}')

    total = (dt.date(ano + 1, 1, 1) - dt.date(ano, 1, 1)).days
    if len(dias) != total or len({e['dt'][:10] for e in eventos}) != total:
        raise ValueError(f'{len(dias)} de {total} dias')
    eventos.sort(key=lambda e: e['dt'])
    for a, b in zip(eventos, eventos[1:]):
        passo = (dt.datetime.fromisoformat(b['dt']) - dt.datetime.fromisoformat(a['dt'])).total_seconds() / 3600
        # Na Antártida (Ferraz) há dias de duas marés com mais de 16 h entre elas.
        if not 0 < passo <= 18:
            raise ValueError(f'intervalo suspeito: {a["dt"]} -> {b["dt"]}')
    return {'nome': cab[1], 'ano': ano, 'lat': graus(lat[1]), 'lon': graus(lon[1]),
            'fuso': float(lon[2].replace(',', '.')), 'nivel': float(nivel[1].replace(',', '.')), 'eventos': eventos}


def achar_estacao(pdf):
    candidatas = []
    for arq in DATA.glob('[0-9]*.json'):
        meta = json.loads(arq.read_text('utf-8'))['metadata']
        dist = max(abs(meta['latitude'] - pdf['lat']), abs(meta['longitude'] - pdf['lon']))
        if dist < 0.03 and meta['tz_offset'] == pdf['fuso'] and abs(meta['nivel_medio_m'] - pdf['nivel']) < 0.02:
            candidatas.append((dist, arq))
    candidatas.sort()
    # Estações vizinhas (as barras de Paranaguá): vale a mais próxima, se for bem mais próxima.
    if len(candidatas) > 1 and candidatas[0][0] < 0.005 and candidatas[1][0] > 4 * candidatas[0][0]:
        candidatas = candidatas[:1]
    if len(candidatas) != 1:
        raise ValueError(f'estação não identificada ({len(candidatas)} candidatas) para {pdf["nome"]}')
    return candidatas[0][1]


def main(args):
    so_conferir = '--conferir' in args
    arquivos = []
    for a in (pathlib.Path(x) for x in args if x != '--conferir'):
        arquivos += sorted(a.rglob('*.pdf')) if a.is_dir() else [a]
    if not arquivos:
        sys.exit(__doc__)
    falhas = 0
    for arq in arquivos:
        try:
            pdf = ler_pdf(arq)
            destino = achar_estacao(pdf)
            atual = json.loads(destino.read_text('utf-8'))
            outros = [e for e in atual['events'] if not e['dt'].startswith(f'{pdf["ano"]}-')]
            atual['events'] = sorted(outros + pdf['eventos'], key=lambda e: e['dt'])
            atual['metadata']['imported_at'] = dt.date.today().isoformat()
            if not so_conferir:
                destino.write_text(json.dumps(atual, ensure_ascii=False, indent=2), 'utf-8')
            print(f'OK    {destino.stem} {pdf["nome"]} {pdf["ano"]}: {len(pdf["eventos"])} marés')
        except (ValueError, subprocess.CalledProcessError) as e:
            falhas += 1
            print(f'FALHA {arq.name}: {e}')
    sys.exit(1 if falhas else 0)


if __name__ == '__main__':
    main(sys.argv[1:])
