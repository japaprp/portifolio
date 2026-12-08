"""Detect new public repository names; never update or publish a project."""
import json
from pathlib import Path
import re
import sys
from urllib.request import Request, urlopen

OWNER = 'japaprp'
BASELINE = Path(__file__).with_name('known_public_repos.json')
VALID_NAME = re.compile(r'^[A-Za-z0-9_.-]{1,100}$')


def public_names(entries):
    if not isinstance(entries, list):
        raise ValueError('resposta do GitHub não é uma lista')
    return {
        row['name'].casefold(): row['name']
        for row in entries
        if isinstance(row, dict)
        and row.get('private') is False
        and row.get('visibility', 'public') == 'public'
        and row.get('owner', {}).get('login', '').casefold() == OWNER
        and isinstance(row.get('name'), str)
        and VALID_NAME.fullmatch(row['name'])
    }


def discover():
    all_names = {}
    for page in range(1, 21):
        request = Request(
            f'https://api.github.com/users/{OWNER}/repos?type=owner&per_page=100&page={page}',
            headers={'Accept': 'application/vnd.github+json', 'User-Agent': 'portfolio-public-discovery'},
        )
        with urlopen(request, timeout=15) as response:
            entries = json.load(response)
        all_names.update(public_names(entries))
        if len(entries) < 100:
            return all_names
    raise RuntimeError('limite de páginas atingido: nenhuma lista parcial foi aceita')


def main():
    known = {name.casefold() for name in json.loads(BASELINE.read_text(encoding='utf-8'))}
    names = discover()
    new = sorted(names[n] for n in names.keys() - known)
    missing = sorted(known - names.keys())
    print(f'Repositórios públicos encontrados: {len(names)}')
    for name in new:
        print(f'Novo para curadoria: {name}')
    for name in missing:
        print(f'Não apareceu na consulta pública; verificar visibilidade ou renomeação: {name}')
    if '--fail-on-change' in sys.argv and (new or missing):
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
