const Gio = imports.gi.Gio;

/* exported getCurrentExtension */
function getCurrentExtension() {
    const meta = {};
    meta.uuid = 'todo.txt@bart.libert.gmail.com';
    const extension = {};

    extension.metadata = meta;
    extension.uuid = meta.uuid;
    extension.type = 2;
    extension.dir = Gio.File.new_for_path('.');
    extension.path = extension.dir.get_path();
    extension.error = '';
    extension.hasPrefs = true;

    const oldSearchPath = imports.searchPath.slice();
    imports.searchPath = [extension.dir.get_parent().get_path()];
    extension.imports = imports[extension.dir.get_basename()];
    imports.searchPath = oldSearchPath;

    return extension;
}

/* exported getSettings */
function getSettings(schema) {
    let extension = getCurrentExtension();

    const GioSSS = Gio.SettingsSchemaSource;

    let schemaDir = extension.dir.get_child('spec/resources/schemas');
    let schemaSource = GioSSS.new_from_directory(schemaDir.get_path(),
        GioSSS.get_default(),
        false);
    let schemaObj = schemaSource.lookup(schema, true);
    return new Gio.Settings({ settings_schema: schemaObj });
}
