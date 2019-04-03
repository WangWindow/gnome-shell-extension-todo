const Clutter = imports.gi.Clutter;
const ModalDialog = imports.ui.modalDialog;
const Signals = imports.signals;
const St = imports.gi.St;

const Gettext = imports.gettext;
const _ = Gettext.domain('todotxt').gettext;

var MessageDialog = class extends ModalDialog.ModalDialog {

    constructor(title, message) {
        super();
        this.message = message;
        this.title = title;
        this.parent({
            styleClass: 'message-dialog'
        });

        const tlabel = new St.Label({
            style_class: 'message-dialog-title',
            text: this.title
        });
        this.contentLayout.add(tlabel, {
            x_align: St.Align.MIDDLE,
            y_align: St.Align.START
        });

        const label = new St.Label({
            style_class: 'message-dialog-label',
            text: this.message,
        });
        label.clutter_text.line_wrap = true;
        this.contentLayout.add(label, {
            y_align: St.Align.MIDDLE
        });

        const buttons = [{
            label: _("Ok"),
            action: () => this._onOkButton(),
            key: Clutter.Return
        }];
        this.setButtons(buttons);
    }

    close() {
        this.parent();
    }

    _onOkButton() {
        this.close();
    }

    open() {
        this.parent();
    }
};
Signals.addSignalMethods(MessageDialog.prototype);

/* vi: set expandtab tabstop=4 shiftwidth=4: */
