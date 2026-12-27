# Plastc website

The website of [Plastc](https://github.com/thomasguillot/plastc): https://plastc-wp.space.fast

Plastc is a WordPress theme with a molded plastic look, for blogs and shops. This site has a home page about it and its documentation, as static pages.

The pages of the documentation are written in the theme, in its [docs/ folder](https://github.com/thomasguillot/plastc/tree/main/docs). To correct one, open a pull request there. Everything else is here.

## Run it

You need [Node.js](https://nodejs.org) 22.23 or later.

```sh
npm install
npm run draft
```

The draft opens on http://localhost:4405. It is built and checked first, and the last line says what is wrong, such as a dead link.

## How it is made

The site uses [documentation-site](https://github.com/thomasguillot/documentation-site), a package with the layout, the components, the search and every check. This repository holds what is only about Plastc: the home page, the pictures, the design, and what is read from the theme.

See [AGENTS.md](AGENTS.md) for where things live, and how to refresh, check, publish and update the site.

## License

GPL-2.0-or-later, like Plastc. See [LICENSE](LICENSE).
