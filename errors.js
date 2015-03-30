const Lang = imports.lang;

const Extension = imports.misc.extensionUtils.getCurrentExtension();
const Logger = Extension.imports.logger;

const TodoTxtError = new Lang.Class({
    Name: 'TodoTxtError',
    type: 'TodoTxtError',
    message: '',

    _init: function(error) {
        if (error === undefined) {
            error = '';
        }
        Logger.error(error);
        this.message = error;
    }
});

/* vi: set expandtab tabstop=4 shiftwidth=4: */
