/**
 * @file EDS serialize: EdsModel plain object → INI string.
 *
 * Browser-compatible (no fs/path).
 * @author Wilkins White
 * @copyright 2026 Daxbot
 */

const { ObjectType } = require('./types');

/** @import { EdsEntry, EdsFileInfo, EdsDeviceInfo, EdsDeviceComissioning, EdsModel } from './types' */

const EOL = '\r\n';

// ─── Formatting helpers ───────────────────────────────────────────────────────

/**
 * @param {number} n
 * @param {number} [pad=0]
 * @returns {string}
 * @private
 */
function _hexPad(n, pad = 0) {
    return `0x${n.toString(16).toUpperCase().padStart(pad, '0')}`;
}

/**
 * @param {*} v
 * @returns {'0'|'1'}
 * @private
 */
function _boolNum(v) {
    return v ? '1' : '0';
}

/**
 * @param {...(string|null|undefined)} parts
 * @returns {string}
 * @private
 */
function _lines(...parts) {
    return parts.filter(l => l !== null && l !== undefined).join(EOL);
}

/**
 *
 * @param {Date|string|number} [d]
 * @returns {string}
 */
function _formatDate(d) {
    const dt = d ? new Date(d) : new Date();
    const mm = String(dt.getMonth() + 1).padStart(2, '0');
    const dd = String(dt.getDate()).padStart(2, '0');
    return `${mm}-${dd}-${dt.getFullYear()}`;
}

/**
 *
 * @param {Date|string|number} [d]
 * @returns {string}
 */
function _formatTime(d) {
    const dt = d ? new Date(d) : new Date();
    let h = dt.getHours();
    const m = String(dt.getMinutes()).padStart(2, '0');
    const ampm = h >= 12 ? 'PM' : 'AM';
    if (h > 12) {
        h -= 12;
    }
    if (h === 0) {
        h = 12;
    }
    return `${h}:${m}${ampm}`;
}

// ─── Section writers ──────────────────────────────────────────────────────────

/**
 * @param {EdsFileInfo} fileInfo
 * @returns {string}
 * @private
 */
function _writeFileInfo(fileInfo) {
    const now = new Date();
    return _lines(
        '[FileInfo]',
        `FileName=${fileInfo.fileName         || ''}`,
        `FileVersion=${fileInfo.fileVersion   || '1'}`,
        `FileRevision=${fileInfo.fileRevision || '1'}`,
        `EDSVersion=${fileInfo.edsVersion     || '4.0'}`,
        `LastEDS=`,
        `Description=${fileInfo.description   || ''}`,
        `CreationTime=${fileInfo.creationTime || _formatTime(now)}`,
        `CreationDate=${fileInfo.creationDate || _formatDate(now)}`,
        `CreatedBy=${fileInfo.createdBy        || ''}`,
        `ModificationTime=${fileInfo.modificationTime || _formatTime(now)}`,
        `ModificationDate=${fileInfo.modificationDate || _formatDate(now)}`,
        `ModifiedBy=${fileInfo.modifiedBy      || ''}`,
    );
}

/**
 * @param {EdsDeviceInfo} deviceInfo
 * @returns {string}
 * @private
 */
function _writeDeviceInfo(deviceInfo) {
    return _lines(
        '[DeviceInfo]',
        `VendorName=${deviceInfo.vendorName                           || ''}`,
        `VendorNumber=${deviceInfo.vendorNumber                       || '0x00000000'}`,
        `ProductName=${deviceInfo.productName                         || ''}`,
        `ProductNumber=${deviceInfo.productNumber                     || '0x00000000'}`,
        `RevisionNumber=${deviceInfo.revisionNumber                   || '0x00000000'}`,
        `OrderCode=${deviceInfo.orderCode                             || ''}`,
        `BaudRate_10=${_boolNum(deviceInfo.baudRate10)}`,
        `BaudRate_20=${_boolNum(deviceInfo.baudRate20)}`,
        `BaudRate_50=${_boolNum(deviceInfo.baudRate50)}`,
        `BaudRate_125=${_boolNum(deviceInfo.baudRate125)}`,
        `BaudRate_250=${_boolNum(deviceInfo.baudRate250)}`,
        `BaudRate_500=${_boolNum(deviceInfo.baudRate500)}`,
        `BaudRate_800=${_boolNum(deviceInfo.baudRate800)}`,
        `BaudRate_1000=${_boolNum(deviceInfo.baudRate1000)}`,
        `SimpleBootUpMaster=${_boolNum(deviceInfo.simpleBootUpMaster)}`,
        `SimpleBootUpSlave=${_boolNum(deviceInfo.simpleBootUpSlave)}`,
        `Granularity=${deviceInfo.granularity                         ?? 0}`,
        `DynamicChannelsSupported=${deviceInfo.dynamicChannelsSupported ?? 0}`,
        `CompactPDO=0`,
        `GroupMessaging=${_boolNum(deviceInfo.groupMessaging)}`,
        `NrOfRXPDO=${deviceInfo.nrOfRXPDO                            ?? 0}`,
        `NrOfTXPDO=${deviceInfo.nrOfTXPDO                            ?? 0}`,
        `LSS_Supported=${_boolNum(deviceInfo.lssSupported)}`,
    );
}

/**
 * @param {Record<string, boolean|number>|undefined} dummyUsage
 * @returns {string}
 * @private
 */
function _writeDummyUsage(dummyUsage) {
    const rows = ['[DummyUsage]'];
    let entries = Object.entries(dummyUsage || {});
    // CiA 306 gives the keys Dummy0001 to Dummy0007. Some tools fail on an
    // empty section, so write each key as 0 (not supported) when the model
    // has none.
    if (entries.length === 0) {
        entries = Array.from({ length: 7 }, (_, i) => [`Dummy000${i + 1}`, false]);
    }
    for (const [k, v] of entries) {
        rows.push(`${k}=${_boolNum(v)}`);
    }
    return rows.join(EOL);
}

/**
 * Write the DeviceComissioning section of a DCF file.
 * @param {EdsDeviceComissioning|undefined} commissioning
 * @returns {string|null} the section, or null if the model has none.
 * @see CiA306 "Device Commissioning" (§5.3.3)
 * @private
 */
function _writeDeviceComissioning(commissioning) {
    if (!commissioning) {
        return null;
    }
    const keys = [
        ['NodeID', commissioning.nodeId],
        ['NodeName', commissioning.nodeName],
        ['Baudrate', commissioning.baudrate],
        ['NetNumber', commissioning.netNumber],
        ['NetworkName', commissioning.networkName],
        ['CANopenManager', commissioning.canopenManager === undefined
            ? undefined : _boolNum(commissioning.canopenManager)],
        ['LSS_SerialNumber', commissioning.lssSerialNumber],
    ];
    const rows = ['[DeviceComissioning]'];
    for (const [key, value] of keys) {
        if (value !== undefined && value !== null) {
            rows.push(`${key}=${value}`);
        }
    }
    return rows.join(EOL);
}

/**
 * @param {string[]|undefined} comments
 * @returns {string}
 * @private
 */
function _writeComments(comments) {
    const arr = comments || [];
    const rows = ['[Comments]', `Lines=${arr.length}`];
    arr.forEach((l, i) => rows.push(`Line${i + 1}=${l}`));
    return rows.join(EOL);
}

/**
 * @param {string} label
 * @param {number[]} indices
 * @returns {string}
 * @private
 */
function _writeObjectList(label, indices) {
    const rows = [`[${label}]`, `SupportedObjects=${indices.length}`];
    indices.forEach((idx, i) => rows.push(`${i + 1}=${_hexPad(idx, 4)}`));
    return rows.join(EOL);
}

/**
 * @param {string} hexKey
 * @param {EdsEntry} entry
 * @returns {string}
 * @private
 */
function _writeEntrySection(hexKey, entry) {
    const rows = [`[${hexKey}]`];
    rows.push(`ParameterName=${entry.parameterName}`);
    rows.push(`ObjectType=${_hexPad(entry.objectType)}`);

    // CANopenNode storage group, encoded as a non-standard comment (CiA-306 tools
    // ignore it). CANopenNode uses only the group of the object, and writes RAM
    // on each sub-object, so a sub-object writes its own group (default RAM).
    rows.push(`;StorageLocation=${entry.storageLocation || 'RAM'}`);

    if (entry.subNumber !== undefined) {
        rows.push(`SubNumber=${_hexPad(entry.subNumber)}`);
    }

    if (entry.dataType !== undefined) {
        rows.push(`DataType=${_hexPad(entry.dataType, 4)}`);
    }

    if (entry.accessType !== undefined) {
        rows.push(`AccessType=${entry.accessType}`);
    }

    if (entry.dataType !== undefined) {
        rows.push(`DefaultValue=${entry.defaultValue ?? ''}`);
    }

    // DCF value (CiA 306 §5.3.1).
    if (entry.parameterValue !== undefined && entry.parameterValue !== null) {
        rows.push(`ParameterValue=${entry.parameterValue}`);
    }

    // CANopenNode minimum string length, encoded as a non-standard comment
    // like ;StorageLocation (CO_stringLengthMin in XDD).
    if (entry.stringLength !== undefined && entry.stringLength !== null && entry.stringLength !== '') {
        rows.push(`;StringLengthMin=${entry.stringLength}`);
    }

    if (entry.lowLimit !== undefined && entry.lowLimit !== '') {
        rows.push(`LowLimit=${entry.lowLimit}`);
    }

    if (entry.highLimit !== undefined && entry.highLimit !== '') {
        rows.push(`HighLimit=${entry.highLimit}`);
    }

    if (entry.pdoMapping !== undefined) {
        rows.push(`PDOMapping=${_boolNum(entry.pdoMapping)}`);
    }

    if (entry.objFlags !== undefined) {
        rows.push(`ObjFlags=${entry.objFlags}`);
    }

    if (entry.compactSubObj !== undefined) {
        rows.push(`CompactSubObj=${_boolNum(entry.compactSubObj)}`);
    }

    // Keys that CiA 306 does not define, in the form that python-canopen
    // reads and writes.
    for (const [key, value] of [
        ['Factor', entry.factor],
        ['Unit', entry.unit],
        ['Description', entry.description],
    ]) {
        if (value !== undefined && value !== null && value !== '') {
            rows.push(`${key}=${value}`);
        }
    }

    return rows.join(EOL);
}

/**
 * @param {number} idx
 * @param {EdsEntry} entry
 * @returns {string}
 * @private
 */
function _writeObjectSection(idx, entry) {
    const hexKey     = idx.toString(16).toUpperCase().padStart(4, '0');
    const isContainer =
        entry.objectType === ObjectType.ARRAY   ||
        entry.objectType === ObjectType.RECORD  ||
        entry.objectType === ObjectType.DEFSTRUCT;

    const parts = [];

    if (isContainer) {
        const subObjects  = entry.subObjects || {};
        const subIndices  = Object.keys(subObjects).map(Number).sort((a, b) => a - b);
        const containerEntry = { ...entry, subNumber: subIndices.length };
        parts.push(_writeEntrySection(hexKey, containerEntry));

        for (const sub of subIndices) {
            parts.push(_writeEntrySection(`${hexKey}sub${sub.toString(16).toUpperCase()}`, subObjects[sub]));
        }
    } else {
        parts.push(_writeEntrySection(hexKey, entry));
    }

    return parts.join(EOL + EOL);
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Serialize an EdsModel plain object to EDS INI text.
 * @param {EdsModel} model - EdsModel as returned by {@link parseEds} or built by the editor.
 * @returns {string} EDS file content (CRLF line endings, per CiA 306).
 */
function serializeEds(model) {
    const { fileInfo, deviceInfo, dummyUsage, comments, objects, deviceComissioning } = model;

    const sortedIndices = Object.keys(objects)
        .map(Number)
        .sort((a, b) => a - b);

    const MANDATORY_INDICES = new Set([0x1000, 0x1001, 0x1018]);
    const mandatory    = sortedIndices.filter(i => MANDATORY_INDICES.has(i));
    const optional     = sortedIndices.filter(
        i => !MANDATORY_INDICES.has(i) && ((i >= 0x1002 && i <= 0x1FFF) || (i >= 0x6000 && i <= 0x9FFF))
    );
    const manufacturer = sortedIndices.filter(i => i >= 0x2000 && i <= 0x5FFF);

    const sections = [
        _writeFileInfo(fileInfo),
        _writeDeviceInfo(deviceInfo),
        _writeDeviceComissioning(deviceComissioning),
        _writeDummyUsage(dummyUsage),
        _writeComments(comments),
        _writeObjectList('MandatoryObjects', mandatory),
    ].filter(section => section !== null);

    for (const idx of mandatory)    {
        sections.push(_writeObjectSection(idx, objects[idx]));
    }
    sections.push(_writeObjectList('OptionalObjects', optional));
    for (const idx of optional)     {
        sections.push(_writeObjectSection(idx, objects[idx]));
    }
    sections.push(_writeObjectList('ManufacturerObjects', manufacturer));
    for (const idx of manufacturer) {
        sections.push(_writeObjectSection(idx, objects[idx]));
    }

    return sections.join(EOL + EOL) + EOL;
}

module.exports = { serializeEds };
