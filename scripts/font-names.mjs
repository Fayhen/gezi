// Reescreve a tabela name de um sfnt. A OFL proíbe que uma versão modificada (um corte é uma) use
// o Reserved Font Name, e a LXGW WenKai GB reserva também 霞鹜 e 落霞孤鹜: as traduções saem.
// https://openfontlicense.org/open-font-license-official-text/

const FAMILY = 1;
const SUBFAMILY = 2;
const UNIQUE_ID = 3;
const FULL_NAME = 4;
const POSTSCRIPT_NAME = 6;
const TYPOGRAPHIC_FAMILY = 16;
const TYPOGRAPHIC_SUBFAMILY = 17;
const COMPATIBLE_FULL_NAME = 18;
const WWS_FAMILY = 21;
const VARIATIONS_POSTSCRIPT_PREFIX = 25;
const LICENSE_DESCRIPTION = 13;
const LICENSE_URL = 14;
export const LICENSE_NAME_IDS = [LICENSE_DESCRIPTION, LICENSE_URL];
const OFL_URL = 'https://openfontlicense.org';
const OFL_DESCRIPTION = `This Font Software is licensed under the SIL Open Font License, Version 1.1. This license is available with a FAQ at: ${OFL_URL}`;
const NAME_IDS_WITH_FAMILY = new Set([
  FAMILY,
  UNIQUE_ID,
  FULL_NAME,
  POSTSCRIPT_NAME,
  TYPOGRAPHIC_FAMILY,
  COMPATIBLE_FULL_NAME,
  WWS_FAMILY,
  VARIATIONS_POSTSCRIPT_PREFIX,
]);

const WINDOWS = 3;
const UNICODE_BMP = 1;
const ENGLISH_US = 0x409;
const FIRST_LANGUAGE_TAG_ID = 0x8000;

const TABLE_RECORD_SIZE = 16;
const NAME_RECORD_SIZE = 12;
const HEAD_CHECKSUM_ADJUSTMENT = 8;
const CHECKSUM_MAGIC = 0xb1b0afba;

function readTables(sfnt) {
  const view = new DataView(sfnt.buffer, sfnt.byteOffset, sfnt.byteLength);
  const tables = new Map();
  for (let index = 0; index < view.getUint16(4); index++) {
    const record = 12 + index * TABLE_RECORD_SIZE;
    const tag = String.fromCharCode(...sfnt.subarray(record, record + 4));
    const offset = view.getUint32(record + 8);
    tables.set(tag, sfnt.slice(offset, offset + view.getUint32(record + 12)));
  }
  return { version: view.getUint32(0), tables };
}

function readNameRecords(name) {
  const view = new DataView(name.buffer, name.byteOffset, name.byteLength);
  const storage = view.getUint16(4);
  return Array.from({ length: view.getUint16(2) }, (_, index) => {
    const at = 6 + index * NAME_RECORD_SIZE;
    const offset = storage + view.getUint16(at + 10);
    return {
      platformId: view.getUint16(at),
      encodingId: view.getUint16(at + 2),
      languageId: view.getUint16(at + 4),
      nameId: view.getUint16(at + 6),
      bytes: name.subarray(offset, offset + view.getUint16(at + 8)),
    };
  });
}

function utf16be(text) {
  const bytes = new Uint8Array(text.length * 2);
  const view = new DataView(bytes.buffer);
  for (let index = 0; index < text.length; index++) {
    view.setUint16(index * 2, text.charCodeAt(index));
  }
  return bytes;
}

function windowsRecord(nameId, text) {
  return {
    platformId: WINDOWS,
    encodingId: UNICODE_BMP,
    languageId: ENGLISH_US,
    nameId,
    bytes: utf16be(text),
  };
}

function compareRecords(a, b) {
  return (
    a.platformId - b.platformId ||
    a.encodingId - b.encodingId ||
    a.languageId - b.languageId ||
    a.nameId - b.nameId
  );
}

function writeNameTable(records) {
  const storage = 6 + records.length * NAME_RECORD_SIZE;
  const size = storage + records.reduce((sum, record) => sum + record.bytes.length, 0);
  const name = new Uint8Array(size);
  const view = new DataView(name.buffer);
  view.setUint16(2, records.length);
  view.setUint16(4, storage);
  let offset = 0;
  records.forEach((record, index) => {
    const at = 6 + index * NAME_RECORD_SIZE;
    view.setUint16(at, record.platformId);
    view.setUint16(at + 2, record.encodingId);
    view.setUint16(at + 4, record.languageId);
    view.setUint16(at + 6, record.nameId);
    view.setUint16(at + 8, record.bytes.length);
    view.setUint16(at + 10, offset);
    name.set(record.bytes, storage + offset);
    offset += record.bytes.length;
  });
  return name;
}

function padded(length) {
  return (length + 3) & ~3;
}

function checksum(bytes) {
  const words = new Uint8Array(padded(bytes.length));
  words.set(bytes);
  const view = new DataView(words.buffer);
  let sum = 0;
  for (let at = 0; at < words.length; at += 4) sum = (sum + view.getUint32(at)) >>> 0;
  return sum;
}

function writeSfnt(version, tables) {
  const tags = [...tables.keys()].sort();
  const entrySelector = Math.floor(Math.log2(tags.length));
  const searchRange = 2 ** entrySelector * TABLE_RECORD_SIZE;
  const directorySize = 12 + tags.length * TABLE_RECORD_SIZE;
  const size = tags.reduce((sum, tag) => sum + padded(tables.get(tag).length), directorySize);
  const sfnt = new Uint8Array(size);
  const view = new DataView(sfnt.buffer);
  view.setUint32(0, version);
  view.setUint16(4, tags.length);
  view.setUint16(6, searchRange);
  view.setUint16(8, entrySelector);
  view.setUint16(10, tags.length * TABLE_RECORD_SIZE - searchRange);
  let offset = directorySize;
  let headOffset;
  tags.forEach((tag, index) => {
    const table = tables.get(tag);
    if (tag === 'head') {
      new DataView(table.buffer, table.byteOffset).setUint32(HEAD_CHECKSUM_ADJUSTMENT, 0);
      headOffset = offset;
    }
    const record = 12 + index * TABLE_RECORD_SIZE;
    sfnt.set(
      [...tag].map((char) => char.charCodeAt(0)),
      record,
    );
    view.setUint32(record + 4, checksum(table));
    view.setUint32(record + 8, offset);
    view.setUint32(record + 12, table.length);
    sfnt.set(table, offset);
    offset += padded(table.length);
  });
  if (headOffset !== undefined) {
    view.setUint32(headOffset + HEAD_CHECKSUM_ADJUSTMENT, (CHECKSUM_MAGIC - checksum(sfnt)) >>> 0);
  }
  return sfnt;
}

function replaceNameRecords(sfnt, replacedIds, records, purpose) {
  const { version, tables } = readTables(new Uint8Array(sfnt));
  if (!tables.has('name')) throw new Error(`Cannot ${purpose}: the font has no name table`);
  const kept = readNameRecords(tables.get('name')).filter(
    (record) => !replacedIds.has(record.nameId) && record.languageId < FIRST_LANGUAGE_TAG_ID,
  );
  tables.set('name', writeNameTable([...kept, ...records].sort(compareRecords)));
  return Buffer.from(writeSfnt(version, tables));
}

export function renameFont(sfnt, { family, subfamily, fullName, postscriptName }) {
  const records = [
    windowsRecord(FAMILY, family),
    windowsRecord(UNIQUE_ID, postscriptName),
    windowsRecord(FULL_NAME, fullName),
    windowsRecord(POSTSCRIPT_NAME, postscriptName),
  ];
  if (subfamily === undefined) {
    return replaceNameRecords(sfnt, NAME_IDS_WITH_FAMILY, records, `rename to ${family}`);
  }
  const replaced = new Set([...NAME_IDS_WITH_FAMILY, SUBFAMILY, TYPOGRAPHIC_SUBFAMILY]);
  records.push(windowsRecord(SUBFAMILY, subfamily));
  return replaceNameRecords(sfnt, replaced, records, `rename to ${family} ${subfamily}`);
}

// A OFL pede a licença junto de cada cópia; nos metadados, um arquivo baixado sozinho a leva.
// O harfbuzz só mantém os nomes 0 a 6 ao cortar: estes entram depois do último corte.
export function addLicenseNames(sfnt) {
  const records = [
    windowsRecord(LICENSE_DESCRIPTION, OFL_DESCRIPTION),
    windowsRecord(LICENSE_URL, OFL_URL),
  ];
  return replaceNameRecords(sfnt, new Set(LICENSE_NAME_IDS), records, 'add the license');
}
