import GLib from 'gi://GLib';
import Gio from 'gi://Gio';

Gio._promisify(Gio.File.prototype, 'load_contents_async');
Gio._promisify(Gio.File.prototype, 'replace_contents_bytes_async', 'replace_contents_finish');

export function expandPath(path) {
    if (!path)
        return path;
    if (path === '~')
        return GLib.get_home_dir();
    if (path === '$HOME')
        return GLib.get_home_dir();
    if (path.startsWith('~/'))
        return GLib.build_filenamev([GLib.get_home_dir(), path.slice(2)]);
    if (path.startsWith('$HOME/'))
        return GLib.build_filenamev([GLib.get_home_dir(), path.slice(6)]);
    return path;
}

export function fileExists(path) {
    return Boolean(path) && GLib.file_test(path, GLib.FileTest.EXISTS);
}

export async function readLines(path, cancellable = null) {
    const file = Gio.File.new_for_path(path);
    const [contents] = await file.load_contents_async(cancellable);
    let content = new TextDecoder().decode(contents);
    content = content.replace(/\r\n/g, '\n');

    if (content === '')
        return [];
    if (content.endsWith('\n'))
        content = content.slice(0, -1);
    if (content === '')
        return [];
    return content.split('\n');
}

export async function writeLines(path, lines) {
    // GLib.Bytes cannot represent a zero-length buffer, so an empty file is
    // written as a single newline. readLines() turns it back into no lines.
    const content = lines.length === 0 ? '\n' : `${lines.join('\n')}\n`;
    const bytes = new GLib.Bytes(new TextEncoder().encode(content));
    await Gio.File.new_for_path(path).replace_contents_bytes_async(
        bytes, null, false, Gio.FileCreateFlags.NONE, null);
}
