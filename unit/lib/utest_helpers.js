const GLib = imports.gi.GLib;
const Gio = imports.gi.Gio;

function deleteFile(file) {
    return file['delete'](null);
}

function makeTemporaryFile(contents) {
    let [file, stream] = Gio.File.new_tmp('XXXXXX.todo.txt_utest.txt');
    stream.get_output_stream().write(contents, null);
    stream.close(null);
    return file;
}

/* vi: set expandtab tabstop=4 shiftwidth=4: */
