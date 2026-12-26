# murdock-html

A ReactJS single page application for the Murdock continuous integration server.

## Development

This application is developed using the [React framework](https://react.dev) and
built with [Vite](https://vite.dev).

Only thing you need is to install [Node.js](https://nodejs.org), version 22.22 or
later, which comes with npm.

### Install requires packages

```
npm install
```

### Start a local development server

Use:

```
npm start
```

[http://localhost:3000](http://localhost:3000) is opened automatically in your
default web browser.

The application uses the Murdock server running on `http://localhost:8000` by
default. Create a `.env.local` file to change the variables of the [.env](.env)
file, for example to use the public API of the RIOT server without any local
Murdock:

```
REACT_APP_MURDOCK_HTTP_BASE_URL=https://ci.riot-os.org
REACT_APP_MURDOCK_WS_URL=wss://ci.riot-os.org/ws/status
```

### Build for deployment

Use:

```
npm run build
```

The content of the `build` folder contains the built application which can be
deployed as-is on a web server.

### Run tests

Use:

```
npm run test
```

### Check code quality

Use:

```
npm run lint
```
