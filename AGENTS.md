# Repository Guidelines

## Application Requirements

- Download a JSON file from a server using JSONPlaceholder or another API that provides sample data.
- Show download progress as a percentage when a usable `Content-Length` is available and the received bytes can be measured against it. If the total size is unknown, show the number of kilobytes downloaded so far. If the received bytes cannot be measured, show a simple loading indicator. Keep the cancel button available in all three states.
- Display the data in a virtualized table that supports at least 1,000 rows. Use TanStack Table for table logic and TanStack Virtual for row virtualization.
- Use a native HTML input for search, without a UI component library or a Search button. Run the search automatically after the user stops typing and highlight the matching text in each result row with color.

## Project Structure & Module Organization

Set up the application with Vite, React, and TypeScript. Organize the code into focused components and keep download, table, and search responsibilities clear. Choose programming patterns that make the application easy to extend and maintain. Keep application code, tests, and assets easy to locate, and document the layout in `README.md`.

## Build, Test, and Development Commands

Add a Docker Compose file that runs the Vite development server in a container so contributors can verify the application. In `README.md`, document prerequisites and the exact commands for setup, local development, running with Docker Compose, building, and testing. List any required environment variables with example values where appropriate.

## Coding Style & Naming Conventions

Follow React and TypeScript conventions. Choose names for variables, functions, and components that convey their purpose, and name files and modules for the behavior they own. Once the project adopts a formatter or linter, check in its configuration and use it for new and edited code.

## Testing Guidelines

Use the selected framework’s test discovery and naming conventions. Add focused tests for new behavior and regression tests for bug fixes. Document how to run an individual test and the full suite when the test runner is introduced.

## Commits & Pull Requests

Start each issue on its own branch from local `master`. Fetch `origin` and fast-forward local `master` to `origin/master` before creating the branch.

When the ticket work is complete, fetch `origin` again and bring the issue branch up to date with `origin/master` before handing off the pull request. After the pull request merges, switch back to local `master` and fast-forward it to `origin/master`.

Use short, imperative commit subjects such as `Add local development command`. In pull requests, summarize the change and report how you verified it. Link related issues when available and include screenshots for visible interface changes.
