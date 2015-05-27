const GLib = imports.gi.GLib;
const Shell = imports.gi.Shell;
const Gio = imports.gi.Gio;
const Lang = imports.lang;
const Extension = imports.misc.extensionUtils.getCurrentExtension();
const Errors = Extension.imports.errors;
const Logger = Extension.imports.logger.Logger;
const Shared = Extension.imports.sharedConstants;

const JsTextFile = new Lang.Class({
    Name: 'JsTextFile',

    _init: function(path, logger) {
        if (typeof logger == 'undefined') {
            this.logger = new Logger();
            this.logger.setPrefix('[todo.txt]');
            this.logger.addLevel('error', '[ERROR ]', Shared.LOG_ERROR);
            this.logger.addLevel('info', '[INFO  ]', Shared.LOG_INFO);
            this.logger.addLevel('detail', '[DETAIL]', Shared.LOG_DETAIL);
            this.logger.addLevel('debug', '[DEBUG ]', Shared.LOG_DEBUG);
            this.logger.addLevel('flow', '[FLOW  ]', Shared.LOG_FLOW);
        }
        else {
            this.logger = logger;
        }
        if (typeof path == 'undefined') {
            throw new Errors.IoError('JsTextFile: no path specified', this.logger.error);
        }
        this.logger.debug('Creating JsTextFile for path ' + path);
        this.path = path;
        this.lines = null;
        this._loadLines();
    },

    // Returns true if file exists, false if not
    exists: function() {
        if (GLib.file_test(this.path, GLib.FileTest.EXISTS)) {
            return true;
        }
        this.logger.error('JsTextFile: File does not exist : ' + this.path);
        return false;
    },

    // Loads all lines from the text file
    _loadLines: function() {
        if (!this.exists()) {
            throw new Errors.IoError('JsTextFile: trying to load non-existing file ' + this.path, this.logger.error);
        }
        let content = Shell.get_file_contents_utf8_sync(this.path).toString();
        if (content.slice(-1) == '\n') {
            content = content.slice(0, -1);
        }
        this.lines = content.split('\n');
    },

    // Returns the number in the lines-array that contains the matching string
    // Returns -1 if text is not found
    _getLineNum: function(text) {
        if (!this.exists()) {
            return -1;
        }
        return this.lines.indexOf(text);
    },

    // Saves the lines to a file
    saveFile: function(removeEmptyLines) {
        if (!this.exists()) {
            return;
        }
        if (removeEmptyLines === true) {
            this._removeEmptyLines();
        }
        let file = Gio.file_new_for_path(this.path);
        try {
            let out = file.replace(null, false, Gio.FileCreateFlags.NONE, null);
            let lines = this.lines.join('\n');
            // make sure file ends with a newline
            Shell.write_string_to_stream(out, lines + '\n');
            out.close(null);
        }
        catch (exception) {
            if (exception.domain == Gio.io_error_quark()) {
                if (exception.code == Gio.IOErrorEnum.PERMISSION_DENIED) {
                    throw new Errors.FileWritePermissionError(this.path, this.logger.error);
                }
            }
            throw new Errors.FileWriteError(exception.toString(), this.path, this.logger.error);
        }
    },

    _removeEmptyLines: function() {
        this.lines = this.lines.filter(function(value) {
            return (value !== '');
        });
    },

    getLines: function() {
        if (!this.exists()) {
            this.logger.error('JsTextFile: no path specified');
        }
        return this.lines;
    },

    removeLine: function(text) {
        let lineNum = this._getLineNum(text);
        if (lineNum == -1) {
            return false;
        }
        this.lines.splice(lineNum, 1);
        return true;
    },

    addLine: function(text) {
        if (!this.exists()) {
            return false;
        }
        this.lines.push(text);
        return true;
    },

    modifyLine: function(oldtext, newtext) {
        if (this.removeLine(oldtext)) {
            return this.addLine(newtext);
        }
        return false;
    },

    setLines: function(newlines) {
        this.lines = newlines;
    }
});

/* vi: set expandtab tabstop=4 shiftwidth=4: */
