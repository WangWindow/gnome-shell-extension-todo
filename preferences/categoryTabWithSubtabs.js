const Gtk = imports.gi.Gtk;
const GObject = imports.gi.GObject;
const Lang = imports.lang;
const Params = imports.misc.params;

const CategoryTabWithSubtabs = new GObject.Class({
    Name: 'CategoryTabWithSubtabs',
    GTypeName: 'CategoryTabWithSubtabs',
    Extends: Gtk.Notebook,

    _init: function(title) {
        this.parent();

        this.titleLabel = new Gtk.Label({
            label: title,
            xalign: 0,
            margin_top: 0
        });
    },

    getTitle: function() {
        return this.titleLabel;
    },

    add: function(element) {
        this.append_page(element, element.getTitle());
    }
});

/* vi: set expandtab tabstop=4 shiftwidth=4: */
