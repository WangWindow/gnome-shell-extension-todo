const Clutter = imports.gi.Clutter;
const Lang = imports.lang;
const St = imports.gi.St;
const Signals = imports.signals;

const ModalDialog = imports.ui.modalDialog;
const ShellEntry = imports.ui.shellEntry;

const Gettext = imports.gettext;
const _ = Gettext.domain('lists').gettext;

const ConfirmDialog = new Lang.Class({
    Name: 'ConfirmDialog',
    Extends: ModalDialog.ModalDialog,

    _init: function(question,callback) {
        this.callback = callback;
        this.question = question;
        this.parent({
            styleClass: 'prompt-dialog'
        });

        let label = new St.Label({
            style_class: 'confirm-dialog-label',
            text: this.question.to_string()
        });

        this.contentLayout.add(label, {
            y_align: St.Align.START
        });

        let buttons = [{
            label: _('Cancel'),
            action: Lang.bind(this, this._onCancelButton),
            key: Clutter.Escape
        },
        {
            label: _('Ok'),
            action: Lang.bind(this, this._onOkButton),
            key: Clutter.Return
        }];
        this.setButtons(buttons);
    },

    close: function() {
        this.parent();
    },

    _onCancelButton: function() {
        this.close();
    },

    _onOkButton: function() {
        this.callback();
        this.close();
    },

    open: function() {
        this.parent();
    },
});
Signals.addSignalMethods(ConfirmDialog.prototype);

/* vi: set expandtab tabstop=4 shiftwidth=4: */

