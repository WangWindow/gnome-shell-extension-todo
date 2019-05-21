FROM bartl/jasmine-gjs
MAINTAINER Bart Libert <bart.libert@gmail.com>

ENV DEBIAN_FRONTEND noninteractive

RUN apt-get update && apt-get install -y -qq --no-install-recommends libglib2.0-bin xvfb xauth dbus-x11 lcov

RUN apt-get clean && rm -rf /var/lib/apt/lists/* /tmp/* /var/tmp/* /usr/share/man/?? /usr/share/man/??_*
