/**
 * @file EDS parse: INI string → EdsModel plain object.
 *
 * Browser-compatible (no fs/path); uses the ini package.
 * @author Wilkins White
 * @copyright 2026 Daxbot
 */

const { parse: parseIni } = require('ini');
const { ObjectType, AccessType } = require('./types');

/** @import { EdsEntry, EdsFileInfo, EdsDeviceInfo, EdsDeviceComissioning, EdsModel } from './types' */

// ─── INI helpers ──────────────────────────────────────────────────────────────

/**
 * Parse an INI string into a case-normalised section map.
 * Keys within sections are lowercased for predictable lookups.
 * @param {string} text
 * @returns {Record<string, Record<string, string>>}
 * @private
 */
function _parseEdsIni(text) {
    // CANopenNode encodes the storage group and the minimum string length as
    // non-standard ";StorageLocation=" and ";StringLengthMin=" comments so
    // CiA-306 tools ignore them. Un-comment them so the ini parser keeps them.
    const prepared = text.replace(/^(\s*);((?:StorageLocation|StringLengthMin)\s*=)/gim, '$1$2');
    const raw = parseIni(prepared);
    const out = {};
    for (const [section, body] of Object.entries(raw)) {
        if (typeof body !== 'object') {
            continue;
        }
        const norm = {};
        for (const [k, v] of Object.entries(body)) {
            norm[k.toLowerCase()] = v;
        }
        out[section.toLowerCase()] = norm;
    }
    return out;
}

// ─── Value coercion helpers ───────────────────────────────────────────────────

/**
 * Parse an integer value to a number, or return undefined.
 *
 * CiA 306 permits a decimal, a hexadecimal (0x prefix) or an octal (leading
 * 0) number, for example 10, 0xA and 012.
 * @param {string|number|null|undefined} s
 * @returns {number|undefined}
 * @see CiA306 "Entry value interpretation" (§4.3)
 * @private
 */
function _parseNum(s) {
    if (s === undefined || s === null || s === '') {
        return undefined;
    }
    const str = String(s).trim();
    const match = str.match(/^([+-]?)(0x[0-9a-f]+|0[0-7]+)$/i);
    if (match) {
        const sign = match[1] === '-' ? -1 : 1;
        const digits = match[2];
        const radix = /^0x/i.test(digits) ? 16 : 8;
        return sign * parseInt(digits.replace(/^0x/i, ''), radix);
    }
    return parseInt(str, 10);
}

/**
 * Parse a Boolean value. CiA 306 writes a Boolean as an integer, 0 for
 * false and any other value for true, in any integer form (1, 0x1, 01).
 * The text "true" and "false" is also accepted. @private
 * @param {string|boolean|null|undefined} s
 * @returns {boolean|undefined}
 */
function _parseBool(s) {
    if (s === undefined || s === null) {
        return undefined;
    }
    if (typeof s === 'boolean') {
        return s;
    }
    const str = String(s).trim().toLowerCase();
    if (str === 'true') {
        return true;
    }
    if (str === 'false' || str === '') {
        return false;
    }
    const n = _parseNum(str);
    return n !== undefined && !isNaN(n) && n !== 0;
}

/**
 * Return a value as text, or undefined if it is missing. The ini parser
 * gives a boolean for the text "true" and "false". @private
 * @param {string|boolean|null|undefined} s
 * @returns {string|undefined}
 */
function _parseText(s) {
    if (s === undefined || s === null) {
        return undefined;
    }
    return String(s);
}

// ─── Section parsers ──────────────────────────────────────────────────────────

/**
 * @param {Record<string, string>} section
 * @returns {EdsEntry}
 * @private
 */
function _parseEntry(section) {
    const entry = {
        parameterName: section['parametername'] ?? '',
        objectType:    _parseNum(section['objecttype']) ?? ObjectType.VAR,
        dataType:      _parseNum(section['datatype']),
        subNumber:     _parseNum(section['subnumber']),
        accessType:    section['accesstype'] ?? AccessType.READ_WRITE,
        defaultValue:  section['defaultvalue'],
        lowLimit:      section['lowlimit'],
        highLimit:     section['highlimit'],
        pdoMapping:    _parseBool(section['pdomapping']),
        objFlags:      _parseNum(section['objflags']),
        compactSubObj: _parseBool(section['compactsubobj']),
    };

    // DCF value (CiA 306 §5.3.1), and the python-canopen keys for the scale
    // factor, the unit and the description. Add each one only if the file
    // has it, so that an EDS model does not get new keys.
    const optional = {
        parameterValue: section['parametervalue'],
        factor:         section['factor'],
        unit:           section['unit'],
        description:    section['description'],
    };
    for (const [key, value] of Object.entries(optional)) {
        const text = _parseText(value);
        if (text !== undefined) {
            entry[key] = text;
        }
    }

    // CANopenNode storage group (the ;StorageLocation comment, un-commented above).
    // Keep the model convention used by XDD parse: omit the default 'RAM'.
    const storage = section['storagelocation'];
    if (storage !== undefined &&
        String(storage).trim() !== '' &&
        String(storage).trim().toUpperCase() !== 'RAM') {
        entry.storageLocation = String(storage).trim();
    }

    // CANopenNode minimum string length (CO_stringLengthMin in XDD), from the
    // ;StringLengthMin comment, un-commented above.
    const stringLength = _parseNum(section['stringlengthmin']);
    if (stringLength !== undefined && !isNaN(stringLength)) {
        entry.stringLength = stringLength;
    }

    return entry;
}

/**
 * @param {Record<string, string>|undefined} section
 * @returns {number[]}
 * @private
 */
function _collectIndexList(section) {
    if (!section) {
        return [];
    }
    const indices = [];
    for (const [k, v] of Object.entries(section)) {
        if (k === 'supportedobjects' || k === 'nrofentries') {
            continue;
        }
        const idx = _parseNum(v);
        if (!isNaN(idx)) {
            indices.push(idx);
        }
    }
    return indices;
}

/**
 * @param {Record<string, Record<string, string>>} sections
 * @returns {EdsFileInfo}
 * @private
 */
function _parseFileInfo(sections) {
    const s = sections['fileinfo'] ?? {};
    return {
        fileName:         s['filename']         ?? '',
        fileVersion:      s['fileversion']       ?? '',
        fileRevision:     s['filerevision']      ?? '',
        edsVersion:       s['edsversion']        ?? '',
        description:      s['description']       ?? '',
        creationTime:     s['creationtime']      ?? '',
        creationDate:     s['creationdate']      ?? '',
        createdBy:        s['createdby']         ?? '',
        modificationTime: s['modificationtime']  ?? '',
        modificationDate: s['modificationdate']  ?? '',
        modifiedBy:       s['modifiedby']        ?? '',
    };
}

/**
 * @param {Record<string, Record<string, string>>} sections
 * @returns {EdsDeviceInfo}
 * @private
 */
function _parseDeviceInfo(sections) {
    const s = sections['deviceinfo'] ?? {};
    return {
        vendorName:               s['vendorname']               ?? '',
        vendorNumber:             s['vendornumber']             ?? '',
        productName:              s['productname']              ?? '',
        productNumber:            s['productnumber']            ?? '',
        revisionNumber:           s['revisionnumber']           ?? '',
        orderCode:                s['ordercode']                ?? '',
        baudRate10:               _parseBool(s['baudrate_10']),
        baudRate20:               _parseBool(s['baudrate_20']),
        baudRate50:               _parseBool(s['baudrate_50']),
        baudRate125:              _parseBool(s['baudrate_125']),
        baudRate250:              _parseBool(s['baudrate_250']),
        baudRate500:              _parseBool(s['baudrate_500']),
        baudRate800:              _parseBool(s['baudrate_800']),
        baudRate1000:             _parseBool(s['baudrate_1000']),
        simpleBootUpMaster:       _parseBool(s['simplebootupmaster']),
        simpleBootUpSlave:        _parseBool(s['simplebootupslave']),
        granularity:              _parseNum(s['granularity'])              ?? 0,
        dynamicChannelsSupported: _parseNum(s['dynamicchannelssupported']) ?? 0,
        groupMessaging:           _parseBool(s['groupmessaging']),
        nrOfRXPDO:                _parseNum(s['nrofrxpdo'])               ?? 0,
        nrOfTXPDO:                _parseNum(s['nroftxpdo'])               ?? 0,
        lssSupported:             _parseBool(s['lss_supported'] ?? s['lsssupported']),
    };
}

/**
 * Parse the DeviceComissioning section of a DCF file.
 * @param {Record<string, Record<string, string>>} sections
 * @returns {EdsDeviceComissioning|undefined} the section, or undefined if
 * the file has none.
 * @see CiA306 "Device Commissioning" (§5.3.3)
 * @private
 */
function _parseDeviceComissioning(sections) {
    const s = sections['devicecomissioning'];
    if (!s) {
        return undefined;
    }
    const out = {
        nodeId:          _parseNum(s['nodeid']),
        nodeName:        _parseText(s['nodename']),
        baudrate:        _parseNum(s['baudrate']),
        netNumber:       _parseNum(s['netnumber']),
        networkName:     _parseText(s['networkname']),
        canopenManager:  _parseBool(s['canopenmanager']),
        lssSerialNumber: _parseNum(s['lss_serialnumber']),
    };
    for (const [key, value] of Object.entries(out)) {
        if (value === undefined || (typeof value === 'number' && isNaN(value))) {
            delete out[key];
        }
    }
    return out;
}

/**
 * @param {Record<string, Record<string, string>>} sections
 * @returns {Record<string, boolean>}
 * @private
 */
function _parseDummyUsage(sections) {
    const s = sections['dummyusage'] ?? {};
    const out = {};
    for (const [k, v] of Object.entries(s)) {
        // The ini parse lowercases keys; normalize to the canonical
        // 'DummyNNNN' form so consumers can rely on the casing.
        const match = k.match(/^dummy([0-9]{4})$/i);
        out[match ? `Dummy${match[1]}` : k] = _parseBool(v);
    }
    return out;
}

/**
 * @param {Record<string, Record<string, string>>} sections
 * @returns {string[]}
 * @private
 */
function _parseComments(sections) {
    const s = sections['comments'] ?? {};
    const lines = _parseNum(s['lines']) ?? 0;
    const comments = [];
    for (let i = 1; i <= lines; i++) {
        comments.push(s[`line${i}`] ?? '');
    }
    return comments;
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Parse an EDS INI string into a plain EdsModel object.
 *
 * The returned model uses the same field names and string types that are
 * stored in the EDS file (dates as "MM-DD-YYYY" strings, vendor numbers as
 * "0x..." strings, baud rates as booleans per rate).
 * @param {string} text - raw EDS file content.
 * @returns {EdsModel} EdsModel plain object.
 */
function parseEds(text) {
    const sections = _parseEdsIni(text);

    const fileInfo   = _parseFileInfo(sections);
    const deviceInfo = _parseDeviceInfo(sections);
    const dummyUsage = _parseDummyUsage(sections);
    const comments   = _parseComments(sections);

    const allIndices = new Set([
        ..._collectIndexList(sections['mandatoryobjects']),
        ..._collectIndexList(sections['optionalobjects']),
        ..._collectIndexList(sections['manufacturerobjects']),
    ]);

    const objects = {};

    for (const index of allIndices) {
        const hexKey  = index.toString(16).toUpperCase().padStart(4, '0');
        const section = sections[hexKey.toLowerCase()];
        if (!section) {
            continue;
        }

        const entry = _parseEntry(section);

        if (
            entry.objectType === ObjectType.ARRAY   ||
            entry.objectType === ObjectType.RECORD  ||
            entry.objectType === ObjectType.DEFSTRUCT
        ) {
            const subObjects = {};
            const prefix     = hexKey.toLowerCase() + 'sub';

            for (const [sectionKey, subSection] of Object.entries(sections)) {
                if (!sectionKey.startsWith(prefix)) {
                    continue;
                }
                const subPart = sectionKey.slice(prefix.length);
                if (!/^[0-9a-f]+$/i.test(subPart)) {
                    continue;
                }
                const subIdx = parseInt(subPart, 16);
                if (!isNaN(subIdx)) {
                    subObjects[subIdx] = _parseEntry(subSection);
                }
            }

            entry.subObjects = subObjects;
        }

        objects[index] = entry;
    }

    const model = { fileInfo, deviceInfo, dummyUsage, comments, objects };
    const deviceComissioning = _parseDeviceComissioning(sections);
    if (deviceComissioning) {
        model.deviceComissioning = deviceComissioning;
    }
    return model;
}

module.exports = { parseEds };
