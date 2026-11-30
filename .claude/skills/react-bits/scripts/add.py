#!/usr/bin/env python3
"""Copia un componente de React Bits (JS + Tailwind) desde el registro local al proyecto.

Uso: python3 -I add.py <NombreComponente> [carpeta_destino]
  carpeta_destino por defecto: src/components/bits
Imprime los archivos escritos y las dependencias npm que hay que instalar.
No sobrescribe archivos existentes.
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
REG = os.path.join(HERE, '..', 'registry')


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    name = sys.argv[1]
    dest = sys.argv[2] if len(sys.argv) > 2 else 'src/components/bits'
    path = os.path.join(REG, f'{name}-JS-TW.json')
    if not os.path.isfile(path):
        sys.exit(f'No existe "{name}". Buscá el nombre exacto en catalog.md.')
    item = json.load(open(path, encoding='utf-8'))
    for f in item.get('files', []):
        rel = f['path']
        if os.path.isabs(rel) or '..' in rel.split('/'):
            sys.exit(f'Ruta sospechosa en el registro: {rel}')
        out = os.path.join(dest, rel)
        if os.path.exists(out):
            print(f'YA EXISTE (no se tocó): {out}')
            continue
        os.makedirs(os.path.dirname(out), exist_ok=True)
        with open(out, 'w', encoding='utf-8') as fh:
            fh.write(f['content'])
        print(f'escrito: {out}')
    deps = item.get('dependencies', [])
    print('dependencias:', ' '.join(deps) if deps else 'ninguna')
    for r in item.get('registryDependencies', []):
        print('también necesita:', r)


if __name__ == '__main__':
    main()
