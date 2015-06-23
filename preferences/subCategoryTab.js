const Gtk = imports.gi.Gtk;
const GObject = imports.gi.GObject;
const Lang = imports.lang;
const Params = imports.misc.params;

const Gettext = imports.gettext.domain('todotxt');
const _ = Gettext.gettext;

const SubCategoryTab = new GObject.Class({
    Name: 'SubCategoryTab',
    GTypeName: 'SubCategoryTab',
    Extends: Gtk.Box,

    _init: function(title, help) {
        this.parent();
        this.label = new Gtk.Label({
            label: title,
            margin_top: 0
        });
        this.orientation = Gtk.Orientation.VERTICAL;
        this.vbox = new Gtk.Box({
            orientation: Gtk.Orientation.VERTICAL,
            border_width: 10,
            vexpand: true,
            spacing: 6
        });
        if (typeof help != 'undefined' && help !== null && help.length !== 0) {
            let helpButton = new Gtk.Button({
                label: _('Help'),
            });

            let buttonBox = new Gtk.HButtonBox({
                layout_style: Gtk.ButtonBoxStyle.END
            });

            helpButton.connect('clicked', Lang.bind(this, function(object) {
                let dialog = new Gtk.MessageDialog({
                    buttons: Gtk.ButtonsType.OK,
                    text: help,
                    message_type: Gtk.MessageType.INFO
                });
                dialog.run();
                dialog.destroy();
            }));
            buttonBox.add(helpButton);
            this.vbox.pack_end(buttonBox, false, false, 0);
        }
        Gtk.Box.prototype.add.call(this, this.vbox);
    },

    add: function(child) {
        if (child === null) {
            return;
        }
        this.vbox.add(child);
    },

    getTitle: function() {
        return this.label;
    }
});

/* vi: set expandtab tabstop=4 shiftwidth=4: */
