# Robert Tucker's Personal Website

![Build Status](https://img.shields.io/github/actions/workflow/status/robertwtucker/robertwtucker-site/ci.yaml)

## Overview

This is the source repository for Robert Tucker's personal website at [https://robertwtucker.com](https://robertwtucker.com). It is:

- Coded with [LazyVim](https://www.lazyvim.org/) and occasionally
  [Zed](https://zed.dev/) on a Mac.
- Built using [Astro](https://astro.build).
- Hosted on [AWS](https://aws.amazon.com/) (S3 and CloudFront).

## Development

There is only one long-running branch. Every push to `master` is built and deployed to S3 + CloudFront by GitHub Actions (`.github/workflows/ci.yaml`). Minor changes are generally applied directly to `master`. Larger, more complex changes are undertaken in a feature branch before being merged with a pull request.

## License

Made available under the [MIT License](LICENSE.md).

## Contact

Have a question or comment? Feel free to [open an issue](https://github.com/robertwtucker/ama/issues/new) or [ask me on X](https://x.com/robertwtucker).
