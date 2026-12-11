import Clutter from 'gi://Clutter';
import GObject from 'gi://GObject';
import St from 'gi://St';

export const TodoTopBar = GObject.registerClass({
    GTypeName: 'TodoTopBar',
}, class extends St.BoxLayout {
    _init(settings) {
        super._init({
            style_class: 'panel-status-menu-box',
        });

        this._settings = settings;
        this._tasks = [];
        this._busy = false;
        this._error = false;

        this._icon = new St.Icon({
            icon_name: 'object-select-symbolic',
            style_class: 'system-status-icon',
        });
        this._label = new St.Label({
            y_align: Clutter.ActorAlign.CENTER,
            style_class: 'todo-panel-label',
        });

        this.add_child(this._icon);
        this.add_child(this._label);

        this._settingsChangedId = settings.connect('changed', (_settings, key) => {
            if (key === 'show-status-icon' || key === 'show-task-count')
                this._render();
        });

        this._render();
    }

    setBusy() {
        this._busy = true;
        this._error = false;
        this._icon.icon_name = 'content-loading-symbolic';
        this._label.text = '…';
        this._icon.visible = true;
        this._label.visible = true;
    }

    setError() {
        this._busy = false;
        this._error = true;
        this._icon.icon_name = 'dialog-error-symbolic';
        this._label.text = '!';
        this._icon.visible = true;
        this._label.visible = true;
    }

    setTasks(tasks) {
        this._tasks = tasks;
        this._busy = false;
        this._error = false;
        this._render();
    }

    _render() {
        if (this._busy || this._error)
            return;

        const showIcon = this._settings.get_boolean('show-status-icon');
        const showCount = this._settings.get_boolean('show-task-count');
        const undone = this._tasks.filter(task => !task.complete).length;

        this._icon.visible = showIcon;
        this._icon.icon_name = 'object-select-symbolic';
        this._label.visible = showCount;
        this._label.text = showCount ? `${undone}` : '';
        this.visible = showIcon || showCount;
    }

    destroy() {
        if (this._settingsChangedId) {
            this._settings.disconnect(this._settingsChangedId);
            this._settingsChangedId = 0;
        }
        this._settings = null;
        super.destroy();
    }
});
