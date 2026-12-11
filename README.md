# Todo.txt GNOME Shell extension

A small, self-contained [todo.txt](http://todotxt.org/) manager for GNOME Shell.

The extension stores tasks in a plain text file using todo.txt syntax. There are
no runtime dependencies, no git submodules, and no Python build tools.

## Features

- Add, edit, complete, archive and delete tasks.
- Priority parsing and optional priority sorting.
- Projects (`+project`) and contexts (`@context`) are kept in the task text.
- Creation and completion dates in `YYYY-MM-DD` format.
- Optional automatic archiving to `done.txt`.
- Optional file watcher: changes made in a text editor show up in the menu.
- Configurable shortcut (`Super+T` by default).
- Native libadwaita preferences page.

The menu only changes the task text file. It does not rewrite task order, and
unknown tokens in a task are preserved.

## Install

Requirements:

- GNOME Shell 45–51
- `glib-compile-schemas`
- `node` only for the optional syntax check (`make check`)

```sh
git clone <this repository>
cd gnome-shell-extension-todo
make install
gnome-extensions enable todo@choco2233
```

On Wayland, log out and back in after installing, then enable the extension.

The extension is installed to:

```text
~/.local/share/gnome-shell/extensions/todo@choco2233
```

To build a distributable zip:

```sh
make pack
```

## Configuration

Open the extension preferences from the panel menu or with:

```sh
gnome-extensions prefs todo@choco2233
```

Default files:

```text
~/.local/share/todo.txt/todo.txt
~/.local/share/todo.txt/done.txt
```

If no todo.txt file exists, open the menu and choose **Create todo.txt and
done.txt in …**, or select an existing file in preferences.

## Todo.txt syntax

```text
(A) 2026-12-11 Write the report +work @desk
x 2026-12-11 2026-12-10 Call the dentist
```

- `(A)` is a priority, from `A` (highest) to `Z` (lowest).
- `+project` and `@context` are ordinary task text tokens.
- A completed task starts with `x` followed by its completion date.
- The first date on an unfinished task is treated as its creation date.

## Notes

This project is a refactor of the original
[todo.txt GNOME Shell extension](https://gitlab.com/todo.txt-gnome-shell-extension/todo-txt-gnome-shell-extension)
by Bart Libert and contributors. The todo.txt format itself is maintained by
the todo.txt community.

## Licence

GPL-2.0-or-later. See [COPYING](COPYING).
