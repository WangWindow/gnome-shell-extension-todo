const Gio = imports.gi.Gio;
const Extension = imports.misc.extensionUtils.getCurrentExtension();

function Settings(schema, schemaDir) {
    this.init(schema, schemaDir);
}

Settings.prototype = {
    schema: null,

    init: function(schema, schemaDir) {
        this.schema = schema;
        if (typeof schemaDir == 'undefined' || schemaDir === null) {
            this.schemaDir = Extension.dir.get_child('schemas');
        }
        else {
            this.schemaDir = Gio.File.new_for_path(schemaDir);
        }
    },

    getSettings: function() {
        const GioSSS = Gio.SettingsSchemaSource;

        let schemaSource;
        if (this.schemaDir.query_exists(null)) {
            schemaSource = GioSSS.new_from_directory(this.schemaDir.get_path(), GioSSS.get_default(), false);
        }
        else {
            schemaSource = GioSSS.get_default();
        }

        let schemaObj = schemaSource.lookup(this.schema, true);
        if (!schemaObj) {
            throw new Error('Schema ' + this.schema + ' could not be found for extension ' + Extension.metadata
                .uuid + '. Please check your installation.');
        }

        return new Gio.Settings({
            settings_schema: schemaObj
        });
    }
};
