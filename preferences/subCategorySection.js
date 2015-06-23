const Gtk = imports.gi.Gtk;
const GObject = imports.gi.GObject;
const Lang = imports.lang;
const Params = imports.misc.params;

const SubCategorySection = new GObject.Class({
    Name: 'SubCategorySection',
    GTypeName: 'SubCategorySection',
    Extends: Gtk.Box,

    _init: function(title) {
        this.parent();
        let label = new Gtk.Label({
            label: '<b>' + title + '</b>',
            use_markup: true,
            xalign: 0
        });
        this.orientation = Gtk.Orientation.VERTICAL;
        this.vbox = new Gtk.Box({
            orientation: Gtk.Orientation.VERTICAL,
            margin_left: 20,
            spacing: 6
        });
        Gtk.Box.prototype.add.call(this, label);
        Gtk.Box.prototype.add.call(this, this.vbox);
    },

    add: function(child) {
        if (child === null) {
            return;
        }
        this.vbox.add(child);
    }
});

/* vi: set expandtab tabstop=4 shiftwidth=4: */
