const Clutter = imports.gi.Clutter;
const Lang = imports.lang;
const St = imports.gi.St;
const Signals = imports.signals;

const ModalDialog = imports.ui.modalDialog;
const ShellEntry = imports.ui.shellEntry;

const Gettext = imports.gettext;
const _ = Gettext.domain('todotxt').gettext;

const ConfirmDialog = new Lang.Class({
    Name: 'ConfirmDialog',
    Extends: ModalDialog.ModalDialog,

    _init: function(title, question, callback) {
        global.log("TELSDFKJLSFJ");
        this.callback = callback;
        this.question = question;
        this.title = title;
        this.parent({
            styleClass: 'confirm-dialog'
        });

        let tlabel = new St.Label({
            style_class: 'confirm-dialog-title',
            text: this.title
        });
        this.contentLayout.add(tlabel, {
            x_align: St.Align.MIDDLE,
            y_align: St.Align.START
        });

        let label = new St.Label({
            style_class: 'confirm-dialog-label',
            text: this.question
        });
        this.contentLayout.add(label, {
            y_align: St.Align.MIDDLE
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
    }
});
Signals.addSignalMethods(ConfirmDialog.prototype);

/* vi: set expandtab tabstop=4 shiftwidth=4: */

