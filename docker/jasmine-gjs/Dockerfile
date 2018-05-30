FROM debian:sid-slim
MAINTAINER Bart Libert <bart.libert@gmail.com>

ENV DEBIAN_FRONTEND noninteractive

WORKDIR /tmp
RUN apt-get update && apt-get install -y -qq --no-install-recommends curl ca-certificates autoconf automake gjs make
RUN curl -L https://github.com/ptomato/jasmine-gjs/archive/7c3de77f73fdded8b73111bb3529b75f85b7334c.tar.gz -o jasmine.tar.gz
RUN mkdir jasmine-gjs && cd jasmine-gjs && tar --strip-components=1 -xf ../jasmine.tar.gz && ./autogen.sh && make && make install

RUN apt-get purge -qq -y curl ca-certificates autoconf automake make && apt-get clean && rm -rf /var/lib/apt/lists/* /tmp/* /var/tmp/* /usr/share/man/?? /usr/share/man/??_* /tmp/jasmine*
