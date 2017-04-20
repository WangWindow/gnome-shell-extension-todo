# Get basic debian sid system and setup locales
FROM debian:sid
ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get autoclean && apt-get clean && apt-get -y update && apt-get -y install sudo apt-utils locales
RUN echo "en_US.UTF-8 UTF-8" > /etc/locale.gen && locale-gen en_US.UTF-8 && dpkg-reconfigure locales && /usr/sbin/update-locale LANG=en_US.UTF-8
ENV LC_ALL en_US.UTF-8
# Setup "runner" user
RUN adduser --disabled-password --gecos '' --ingroup staff runner
RUN adduser runner sudo
RUN echo '%sudo ALL=(ALL) NOPASSWD:ALL' >> /etc/sudoers
USER runner
ENV DEBIAN_FRONTEND=noninteractive
RUN mkdir /home/runner/jhbuild
WORKDIR /home/runner/jhbuild
RUN sudo apt-get install -y git make gettext python
# Setup git proxy if http_proxy exists
RUN if [ -n "${http_proxy}" ]; then git config --global http.proxy $http_proxy; fi
# Install jhbuild
RUN git clone --depth=1 https://git.gnome.org/browse/jhbuild
WORKDIR jhbuild
RUN ./autogen.sh --simple-install && make && make install
RUN mkdir -p /home/runner/bin
RUN ln -sf /home/runner/.local/bin/jhbuild /home/runner/bin/jhbuild
RUN chmod a+x /home/runner/bin/jhbuild
ENV PATH=/home/runner/bin:${PATH}
# Set up git user
RUN git config --global user.name "runner"
RUN git config --global user.email "runner"
# Install gitproxy tool and configure if necessary
ADD gitproxy /home/runner/bin
RUN if [ -n "${http_proxy}" ]; then git config --global core.gitproxy /home/runner/bin/gitproxy; fi
# Configure the keyboard and set bash as the default shell, as some build steps need this
RUN echo "keyboard-configuration  keyboard-configuration/variant  select  English (US)" | sudo debconf-set-selections
ENV SHELL=/bin/sh
RUN echo "dash dash/sh boolean false" | sudo debconf-set-selections
RUN sudo DEBIAN_FRONTEND=noninteractive dpkg-reconfigure dash
# small fix for jhbuild to be able to use sticky_date on modules that don't use the master branch
ADD jhbuild_sticky_date_branch.patch /home/runner
RUN cd /home/runner/jhbuild/jhbuild && git apply ~/jhbuild_sticky_date_branch.patch
# Set fixed date for jhbuild
RUN mkdir /home/runner/.config
RUN cp /home/runner/jhbuild/jhbuild/examples/sample.jhbuildrc /home/runner/.config/jhbuildrc
ENV STICKY_DATE='2017-04-03'
RUN echo "sticky_date='${STICKY_DATE}'" >> /home/runner/.config/jhbuildrc
# Patch for totem-parser which does not build with latests gmime3
# RUN jhbuild updateone -D ${STICKY_DATE} totem-pl-parser
# ADD totem_pl_parser_hack.patch /home/runner
# RUN cd /home/runner/jhbuild/checkout/totem-pl-parser && git apply ~/totem_pl_parser_hack.patch
# Install dependencies
RUN sudo apt-get -y install pkgconf automake libtool libxml2-dev libxslt-dev itstool intltool libxml2-utils xsltproc docbook-xsl docbook-xml rarian-compat libpcre3-dev libffi-dev zlib1g-dev python3-dev libcairo2-dev flex bison ragel g++ libxft-dev libjpeg-dev libtiff5-dev libdbus-1-dev libxtst-dev xutils-dev xkb-data libxcb-xkb-dev xmlto doxygen desktop-file-utils libegl1-mesa-dev libepoxy-dev valac libsystemd-dev libpolkit-gobject-1-dev libdbus-glib-1-dev libgudev-1.0-dev libusb-1.0-0-dev libnss3-dev libcanberra-gtk-dev libpam0g-dev libplymouth-dev libcanberra-gtk3-dev libp11-kit-dev libgnutls28-dev libproxy-dev libsqlite3-dev libarchive-dev libyaml-dev uuid-dev gperf libudev-dev argyll liblcms2-dev libxkbfile-dev libexiv2-dev libexif-dev libgbm-dev ninja-build
# Build modules
RUN jhbuild build glib
RUN jhbuild build vala --nodeps
RUN jhbuild build hicolor-icon-theme xorg-xproto libcroco librsvg adwaita-icon-theme dconf accountsservice upower gdm gnome-backgrounds gcab json-glib m4-common glib-networking libsoup appstream-glib colord-gtk iso-codes gnome-desktop pcre2 vte gnome-color-manager gstreamer gst-plugins-base
RUN jhbuild build cogl
RUN jhbuild build libwacom
RUN jhbuild build libinput
RUN jhbuild build clutter
RUN jhbuild build clutter-gtk
RUN jhbuild build libmbim
RUN jhbuild build libqmi
RUN jhbuild build ModemManager
RUN jhbuild build geoclue
RUN jhbuild build libnotify
RUN jhbuild build libsecret
RUN jhbuild build graphene
RUN jhbuild build gst-plugins-bad
RUN jhbuild build gst-plugins-good
RUN jhbuild build WebKit
RUN jhbuild build librest
RUN jhbuild build telepathy-glib
RUN jhbuild build gnome-online-accounts
RUN jhbuild build geocode-glib
RUN jhbuild build libgweather
RUN jhbuild build pygobject
RUN jhbuild build NetworkManager
RUN jhbuild build PackageKit
RUN jhbuild build ibus
RUN jhbuild build gnome-settings-daemon
RUN jhbuild build libgtop
RUN jhbuild build sound-theme-freedesktop
RUN jhbuild build gmime3
RUN jhbuild build totem-pl-parser
RUN jhbuild build grilo
RUN jhbuild build gnome-bluetooth
RUN jhbuild build mobile-broadband-provider-info
RUN jhbuild build network-manager-applet
RUN jhbuild build clutter-gst
RUN jhbuild build gnome-video-effects
RUN jhbuild build cheese
RUN jhbuild build libpinyin
RUN jhbuild build ibus-libpinyin
RUN jhbuild build ibus-anthy
RUN jhbuild build ibus-hangul
RUN jhbuild build libgnomekbd
RUN jhbuild build gnome-control-center
RUN jhbuild build gnome-getting-started-docs
RUN jhbuild build gcr
RUN jhbuild build gnome-keyring
RUN jhbuild build xtrans
RUN jhbuild build gnome-session
RUN jhbuild build uhttpmock
RUN jhbuild build libgdata
RUN jhbuild build evolution-data-server
RUN jhbuild build mozjs38
RUN jhbuild build gjs
RUN jhbuild build zenity
RUN jhbuild build mutter
RUN jhbuild build telepathy-logger
RUN jhbuild build gnome-shell
RUN jhbuild build gnome-menus
RUN jhbuild build gnome-shell-extensions
RUN jhbuild build cantarell-fonts
RUN jhbuild build gnome-themes-standard
RUN jhbuild build gnome-user-docs
RUN jhbuild build udisks
RUN jhbuild build gvfs
RUN jhbuild build mousetweaks
RUN jhbuild build pyatspi2
RUN jhbuild build speech-dispatcher
RUN jhbuild build orca
RUN jhbuild build gssdp
RUN jhbuild build gupnp
RUN jhbuild build gupnp-av
RUN jhbuild build gupnp-dlna
RUN jhbuild build libgee
RUN jhbuild build libgrss
RUN jhbuild build libmediaart
RUN jhbuild build libgsf
RUN jhbuild build tracker
RUN jhbuild build rygel
RUN jhbuild build telepathy-mission-control
RUN jhbuild build vino
RUN jhbuild build gnome-initial-setup
RUN jhbuild build gnome-autoar
RUN jhbuild build nautilus
RUN jhbuild build gnome-user-share
RUN jhbuild build meta-gnome-core-shell
RUN jhbuild build baobab
RUN jhbuild build glade
RUN jhbuild build libpeas
RUN jhbuild build eog
RUN jhbuild build meson
RUN jhbuild build libhttpseverywhere
RUN jhbuild build epiphany
RUN jhbuild build libgxps
RUN jhbuild build evince
RUN jhbuild build file-roller
RUN jhbuild build gtksourceview-3
RUN jhbuild build gspell
RUN jhbuild build gedit
RUN jhbuild build gnome-calculator
RUN jhbuild build gnome-calendar
RUN jhbuild build gnome-characters
RUN jhbuild build gsound
RUN jhbuild build gnome-clocks
RUN jhbuild build folks
RUN jhbuild build libchamplain
RUN jhbuild build gnome-contacts
RUN jhbuild build libgfbgraph
RUN jhbuild build libzapojit
RUN jhbuild build gnome-online-miners
RUN jhbuild build libgepub
RUN jhbuild build gnome-documents
RUN jhbuild build gnome-font-viewer
RUN jhbuild build gnome-maps
RUN jhbuild build babl
RUN jhbuild build gegl
RUN jhbuild build gom
RUN jhbuild build grilo-plugins
RUN jhbuild build gnome-photos
RUN jhbuild build gnome-screenshot
RUN jhbuild build fwupd
RUN jhbuild build gnome-software
RUN jhbuild build libwnck
RUN jhbuild build mm-common
RUN jhbuild build libsigcplusplus-2.0
RUN jhbuild build cairomm-1.0
RUN jhbuild build glibmm-2.4
RUN jhbuild build pangomm-1.4
RUN jhbuild build atkmm-1.6
RUN jhbuild build gtkmm-3
RUN jhbuild build gnome-system-monitor
RUN jhbuild build gnome-terminal
RUN jhbuild build gnome-weather
RUN jhbuild build sushi
RUN jhbuild build totem
RUN jhbuild build yelp
RUN jhbuild build gnome-disk-utility
RUN jhbuild build gtk-vnc
RUN jhbuild build libgovirt
RUN jhbuild build osinfo-db-tools
RUN jhbuild build libosinfo
RUN jhbuild build libvirt-glib
RUN jhbuild build phodav
RUN jhbuild build spice-protocol
RUN jhbuild build usbredir
RUN jhbuild build spice-gtk
RUN jhbuild build gnome-boxes
RUN jhbuild build gnome-logs
RUN jhbuild build meta-gnome-core-utilities
RUN jhbuild build meta-gnome-core
RUN jhbuild build
