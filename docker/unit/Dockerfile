FROM debian:sid
ENV LANG C
RUN apt-get autoclean && apt-get clean
RUN apt-get -y update && DEBIAN_FRONTEND=noninteractive apt-get -y install git make autoconf automake gettext pkgconf yelp-tools \
    ninja-build libxext-dev doxygen libxfixes-dev libstartup-notification0-dev libxcomposite-dev \
    fontconfig libtag1-dev xwayland libnl-route-3-dev libhyphen-dev zlib1g-dev libspeex-dev libgnutls28-dev \
    libxkbfile-dev libfontconfig1-dev libffi-dev libwavpack-dev libxft-dev libsqlite3-dev \
    libnl-genl-3-dev libxrandr-dev libfreetype6-dev libxrender-dev liboauth-dev libxt-dev libxtst-dev \
    libcairo2-dev libplymouth-dev libxcb-xkb-dev libgbm-dev libpng-dev libpolkit-agent-1-dev libdrm-dev \
    libasound2-dev libepoxy-dev libevdev-dev libdbus-1-dev xserver-xorg-input-wacom libnss3-dev libdbus-glib-1-dev \
    libpcre3-dev libusb-1.0-0-dev libxslt1-dev libmozjs-24-dev libicu-dev libgudev-1.0-dev libsbc-dev libmtdev-dev \
    libflac-dev libproxy-dev uuid-dev libavahi-gobject-dev libegl1-mesa-dev libsndfile1-dev libjson-c-dev libv4l-dev \
    libxcb-dri2-0-dev xutils-dev libcanberra-gtk-dev libsm-dev libudev-dev liblcms2-dev libenchant-dev \
    libpolkit-gobject-1-dev libndp-dev python3-cairo-dev libcanberra-gtk3-dev libsystemd-dev python3-dev \
    libxklavier-dev libical-dev libxml2-dev libxdamage-dev libvpx-dev libxi-dev libgles2-mesa-dev \
    bison libpam0g-dev libcap-dev libdb-dev libcups2-dev intltool iptables libtiff5-dev meson ppp-dev ragel \
    libreadline-dev libwebp-dev ruby flex desktop-file-utils libgcrypt20-dev argyll libldap2-dev docbook-xml \
    wireless-tools docbook-xsl cmake valac gperf xmlto libgl1-mesa-dev socat libgstreamer1.0-dev sudo autoconf-archive \
    python-gi
RUN adduser --disabled-password --gecos '' --ingroup staff runner
RUN adduser runner sudo
RUN echo '%sudo ALL=(ALL) NOPASSWD:ALL' >> /etc/sudoers
USER runner
RUN mkdir /home/runner/jhbuild
WORKDIR /home/runner/jhbuild
RUN if [ -n "${http_proxy}" ]; then git config --global http.proxy $http_proxy; fi
RUN git clone --depth=1 https://git.gnome.org/browse/jhbuild
WORKDIR jhbuild
RUN ./autogen.sh --simple-install && make && make install
RUN mkdir -p /home/runner/bin
RUN ln -sf /home/runner/.local/bin/jhbuild /home/runner/bin/jhbuild
RUN chmod a+x /home/runner/bin/jhbuild
ENV PATH=/home/runnner/bin:${PATH}
ADD gitproxy /home/runner/bin
RUN if [ -n "${http_proxy}" ]; then git config --global core.gitproxy /home/runner/bin/gitproxy; fi
USER root
RUN DEBIAN_FRONTEND=noninteractive apt-get install -y
USER runner
RUN /home/runner/bin/jhbuild build gnome-shell --nodeps
