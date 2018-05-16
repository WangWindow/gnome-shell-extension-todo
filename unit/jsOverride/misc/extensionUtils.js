const Gio = imports.gi.Gio;

function getCurrentExtension() {
    let meta = {};
    meta.uuid = 'todo.txt@bart.libert.gmail.com'
    let extension = {};

    extension.metadata = meta;
    extension.uuid = meta.uuid;
    extension.type = 2;
    extension.dir = Gio.File.new_for_path('.');
    extension.path = extension.dir.get_path();
    extension.error = '';
    extension.hasPrefs = true;

    let oldSearchPath = imports.searchPath.slice();
    imports.searchPath = [extension.dir.get_parent().get_path()];
    extension.imports = imports[extension.uuid];
    imports.searchPath = oldSearchPath;

    return extension;
}
