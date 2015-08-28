const GObject = imports.gi.GObject;
const Gtk = imports.gi.Gtk;

const _ = imports.gettext.domain('todotxt').gettext;

const CategoryTab = new GObject.Class({
    Name: 'CategoryTab',
    GTypeName: 'CategoryTab',
    Extends: Gtk.Box,

    _init: function(title) {
        this.parent();
        this.orientation = Gtk.Orientation.VERTICAL;
        this.border_width = 10;
        this.vexpand = true;
        this.spacing = 6;

        this.titleLabel = new Gtk.Label({
            label: _(title),
            xalign: 0,
            margin_top: 0
        });
    },

    getTitle: function() {
        return this.titleLabel;
    }
});

/* vi: set expandtab tabstop=4 shiftwidth=4: */
