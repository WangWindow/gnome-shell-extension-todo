const Lang = imports.lang;

const Extension = imports.misc.extensionUtils.getCurrentExtension();
const Logger = Extension.imports.logger;

const Gettext = imports.gettext;
const _ = Gettext.domain('todotxt').gettext;

const TodoTxtErrorTypes = {
    TODO_TXT_ERROR: 0,
    FILE_WRITE_PERMISSION_ERROR: 1,
    FILE_WRITE_ERROR: 2
};

const TodoTxtError = new Lang.Class({
    Name: 'TodoTxtError',
    type: TodoTxtErrorTypes.TODO_TXT_ERROR,
    message: '',

    _init: function(error) {
        if (error === undefined) {
            error = '';
        }
        Logger.error(error);
        this.message = error;
    }
});

const FileWritePermissionError = new Lang.Class({
    Name: 'FileWritePermissionError',
    type: TodoTxtErrorTypes.FILE_WRITE_PERMISSION_ERROR,
    Extends: TodoTxtError,

    _init: function(filename) {
        this.parent(_('The file ' + filename + ' cannot be written. Please check its permissions'));
    }
});

const FileWriteError = new Lang.Class({
    Name: 'FileWriteError',
    type: TodoTxtErrorTypes.FILE_WRITE_ERROR,
    Extends: TodoTxtError,

    _init: function(error, filename) {
        this.parent(_('An error occured while writing to ' + filename + ': ' + error));
    }
});

/* vi: set expandtab tabstop=4 shiftwidth=4: */
