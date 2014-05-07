const GLib = imports.gi.GLib;
const Gio = imports.gi.Gio;
const Lang = imports.lang;
const Params = imports.misc.params;

const Extension = imports.misc.extensionUtils.getCurrentExtension();
const Errors = Extension.imports.errors;
const File = Extension.imports.jsTextFile;
const Utils = Extension.imports.utils;

const Settings = new Lang.Class({
    Name: 'Settings',
    _loadedSettings: null,
    _settingsMap: {},
    _settings: null,
    _connectedSignals: [],
    logger: null,

    _parseJson: function(settingsFile) {
        if (settingsFile === undefined) {
            settingsFile = Extension.path + '/settings.json';
        }
        let jsonFile = new File.JsTextFile(settingsFile);
        try {
            this._loadedSettings = JSON.parse(jsonFile.getLines().join(''));
        }
        catch (err) {
            if (err.name == 'SyntaxError') {
                throw new Errors.JsonError(settingsFile + ' is not a valid JSON file');
            }
            throw err;
        }
    },

    _createGioSettings: function(schema, schemaDir) {
        if (typeof schemaDir == 'undefined' || schemaDir === null) {
            schemaDir = Extension.dir.get_child('schemas');
        }
        else {
            schemaDir = Gio.File.new_for_path(schemaDir);
        }
        let schemaSource;
        const GioSSS = Gio.SettingsSchemaSource;
        if (schemaDir.query_exists(null)) {
            schemaSource = GioSSS.new_from_directory(schemaDir.get_path(), GioSSS.get_default(), false);
        }
        else {
            schemaSource = GioSSS.get_default();
        }
        let schemaObj = schemaSource.lookup(schema, true);
        if (!schemaObj) {
            throw new Error('Schema ' + schema + ' could not be found for extension ' + Extension.metadata.uuid +
                '. Please check your installation.');
        }

        this._settings = new Gio.Settings({
            settings_schema: schemaObj
        });
    },

    _init: function(params) {
        let parameters = Params.parse(params, {
            settingsFile: undefined,
            schema: null,
            schemaDir: null,
            logger: null
        });
        if (typeof parameters.logger == 'undefined' || parameters.logger === null) {
            this.logger = Utils.getDefaultLogger();
            this.logger.warning('Using default logger instead of injected one');
        }
        else {
            this.logger = parameters.logger;
        }
        this._parseJson(parameters.settingsFile);
        this._createGioSettings(parameters.schema, parameters.schemaDir);
        this._connectedSignals = [];
    },

    getType: function(setting) {
        if (typeof this._loadedSettings[setting] == 'undefined') {
            return null;
        }
        if (typeof this._loadedSettings[setting].type == 'undefined') {
            return null;
        }
        return this._loadedSettings[setting].type;
    },

    getValueObject: function(setting) {
        if (typeof this._loadedSettings[setting] == 'undefined') {
            return null;
        }
        if (typeof this._loadedSettings[setting].value_object == 'undefined') {
            return null;
        }
        return this._loadedSettings[setting].value_object;
    },

    getSignature: function(setting) {
        return this._loadedSettings[setting].signature;
    },

    exists: function(setting) {
        return this._loadedSettings.hasOwnProperty(setting);
    },

    _translatePath: function(path) {
        return path.replace('$HOME', GLib.get_home_dir()).replace('~', GLib.get_home_dir());
    },

    _getFromSchema: function(setting) {
        if (this.getType(setting) == 'boolean') {
            return this._settings.get_boolean(setting);
        }
        if (this.getType(setting) == 'string') {
            return this._settings.get_string(setting);
        }
        if (this.getType(setting) == 'path') {
            return this._translatePath(this._settings.get_string(setting));
        }
        if (this.getType(setting) == 'integer') {
            return this._settings.get_int(setting);
        }
        if (this.getType(setting) == 'dictionary') {
            let valueObject = this.getValueObject(setting);
            let value = this._settings.get_value(setting);
            if (valueObject !== null) {
                let dictionary = value.unpack();
                let valueArray = valueObject.split('.');
                let ctr = Extension.imports;
                for (let element in valueArray) {
                    if (valueArray.hasOwnProperty(element)) {
                        ctr = ctr[valueArray[element]];
                    }
                }
                for (let key in dictionary) {
                    if (dictionary.hasOwnProperty(key)) {
                        dictionary[key] = new ctr(dictionary[key]);
                    }
                }
                return dictionary;
            }
            return value.deep_unpack();
        }
        if (this.getType(setting) == 'shortcut') {
            return this._settings.get_strv(setting)[0];
        }
        return null;
    },

    _keyExistsInSchema: function(setting) {
        return (this._settings.list_keys().indexOf(setting) != -1);
    },

    _jsonHasDefault: function(setting) {
        return (typeof this._loadedSettings[setting].default_value != 'undefined');
    },

    _getDefaultFromJson: function(setting) {
        return this._loadedSettings[setting].default_value;
    },

    _getTypeBasedDefault: function(setting) {
        if (this.getType(setting) == 'boolean') {
            return false;
        }
        if (this.getType(setting) == 'string') {
            return '';
        }
        if (this.getType(setting) == 'path') {
            return this._translatePath('~');
        }
        if (this.getType(setting) == 'integer') {
            return 0;
        }
        if (this.getType(setting) == 'dictionary') {
            return [];
        }
        this.logger.error('Could not return correct value for ' + setting);
        return null;

    },

    get: function(setting) {
        if (this.getType(setting) === null) {
            return null;
        }
        if (this._keyExistsInSchema(setting)) {
            return this._getFromSchema(setting);
        }
        if (this._jsonHasDefault(setting)) {
            this.logger.info(setting + ' not found in schema, using default value from json file');
            return this._getDefaultFromJson(setting);
        }
        this.logger.info(setting + ' not found in schema, trying to use type-based default value');
        return this._getTypeBasedDefault(setting);
    },

    set: function(setting, value) {
        this.logger.debug('Setting ' + setting + ' to ' + value);

        if (this.getType(setting) == 'boolean') {
            this._settings.set_boolean(setting, value);
            return;
        }

        if (this.getType(setting) == 'string' || this.getType(setting) == 'path') {
            if (typeof value == 'string') {
                this._settings.set_string(setting, value);
                return;
            }
            else {
                throw new Errors.SettingsTypeError(setting, 'string', value);
            }
        }

        if (this.getType(setting) == 'integer') {
            if (typeof value == 'number') {
                this._settings.set_int(setting, value);
                return;
            }
            else {
                throw new Errors.SettingsTypeError(setting, 'integer', value);
            }
        }

        if (this.getType(setting) == 'dictionary') {
            let variant = null;
            if (this.getValueObject(setting) !== null) {
                let keyType = new GLib.VariantType(this.getSignature(setting)).element().key();
                let dictToWrite = [];
                for (let key in value) {
                    if (value.hasOwnProperty(key)) {
                        dictToWrite.push(GLib.Variant.new_dict_entry(new GLib.Variant(keyType.dup_string(),
                            key), value[key].toVariant()));
                    }
                }
                variant = GLib.Variant.new_array(null, dictToWrite);
            }
            else {
                variant = new GLib.Variant(this.getSignature(setting), value);
            }
            this._settings.set_value(setting, variant);
            return;
        }

        if (this.getType(setting) == 'shortcut') {
            this._settings.set_strv(setting, [value]);
            return;
        }
        this.logger.error('Trying to set non-existing setting ' + setting);
    },

    getGioSettings: function() {
        return this._settings;
    },

    registerForChange: function(setting, callback) {
        try {
            this._connectedSignals.push(this._settings.connect('changed::' + setting, callback));
        }
        catch (err) {
            this.logger.error('Could not register for changed signal on setting ' + setting + ' : ' + err);
        }
    },

    unregisterCallbacks: function() {
        if (this._connectedSignals !== null) {
            this._connectedSignals.forEach(Lang.bind(this, function(signal) {
                if (signal !== undefined && signal !== null && signal !== 0) {
                    this._settings.disconnect(signal);
                }
            }));
        }
        this._connectedSignals = [];
    }
});

/* vi: set expandtab tabstop=4 shiftwidth=4: */
