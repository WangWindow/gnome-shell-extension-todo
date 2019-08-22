const {Clutter, GObject, St} = imports.gi;
const PopupMenu = imports.ui.popupMenu;
const Me = imports.misc.extensionUtils.getCurrentExtension();
const TodoTxtItem = Me.imports.third_party.jsTodoTxt.jsTodoTxt.TodoTxtItem;
const Gettext = imports.gettext;
const _ = Gettext.domain('todotxt').gettext;

/* exported NewTaskEntry */
var NewTaskEntry = GObject.registerClass({
    GTypeName: 'NewTaskEntry'
}, class extends PopupMenu.PopupBaseMenuItem {
    _init(params) {
        super._init(params);
        const entry = new St.Entry({
            name: 'newTaskEntry',
            hint_text: _("New task..."),
            track_hover: true,
            can_focus: true
        });

        this.add_style_class_name('newTaskSection');
        entry.add_style_class_name('run-dialog-entry');

        const tasksMenu = this.menu;
        const entryNewTask = entry.clutter_text;

        entryNewTask.connect('key-press-event', (origin, event) => {
            const symbol = event.get_key_symbol();
            if ((symbol == Clutter.Return) || (symbol == Clutter.KP_Enter)) {
                const text = origin.get_text();
                origin.set_text('');
                if (!this.keepOpenAfterNew) {
                    tasksMenu.close();
                }
                if (text === '') {
                    return;
                }
                this.topbar.update({
                    busy: true
                });
                const newTask = new TodoTxtItem(text, this.enabledExtensions);
                this.decorator.addLoggingToNamespace(newTask);
                this.addTask(newTask);
            }
        });
        this.add(entry);
    }
});

/* vi: set expandtab tabstop=4 shiftwidth=4: */
