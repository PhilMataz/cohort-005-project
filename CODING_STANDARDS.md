# Coding standards

## Input and errors

### Throw what the user cannot fix, return what they can

A loader or an action that cannot continue throws, so the route has one
success path. A form the user can correct returns field errors, the shape
`parseFormData` produces.

```ts
if (!course) throw data("Course not found", { status: 404 });
```

### Parse once at the edge, trust inside

Form data, search parameters, route parameters and request bodies go through a
zod schema (`app/lib/validation.ts`) before the values reach any query. After
that the value has a type and nobody checks it again.

Numbers need it most: `Number("")` is `0`, and an empty `lessonId` once opened
lesson 0 for every learner.

### Catch the narrowest thing you can, and log the whole error

A `catch` that swallows everything hides the bug. Log the error itself, not
only its message: the stack is the useful part.

### Render user-written text with `renderComment`

`renderMarkdown` lets raw HTML through and is only for course content written
by instructors. Anything else a person typed is escaped before it becomes HTML.

## Data

### Wrap related writes in a transaction

Two writes that must both land, or neither, go in a transaction. (The refund
bug: the refund was approved, the enrollment was never ended, and the learner
kept the course.)

### Avoid the N+1

A query in a loop becomes a join, or one query with an `IN`. The notes loader
once ran one query per lesson, forty lessons per course.

### Paginate anything that can grow

If the row count is a function of how long the product has been alive, add a
limit. The instructor's students page timed out on the first big course.

### Soft-delete anything a person can point at

If another row references it, or a person has a link to it, mark it deleted and
filter it out on read. Deleting a lesson used to take the learners' notes and
bookmarks with it.

### Store money as integer cents

See [ADR-0005](./docs/adr/0005-store-money-as-integer-cents.md).

### Store timestamps as ISO strings in UTC

The refund window closed a day early for learners in Sydney before this.

### Enumerations live in the schema file

A status string that the code compares against is an enum in `app/db/schema.ts`,
and every comparison uses the enum. Refund status was once `"pending"` in four
files and `"Pending"` in one.

### Migrations are forward-only

An applied migration stays as it is. Write another one.

## Design

### Check permission in the action, not only the loader

They are separate requests. For a week anybody who was signed in could approve
a refund by posting to `/admin/refunds`.

### A route asks the module for data the module owns

Once a module owns a feature's data, the route gets it from the module and does
not import `~/db` or `drizzle-orm` for it. A query in the loader splits the
feature's rules across two files, and the module's tests stop covering what the
page shows. `npm run lint:boundaries` enforces this only for the instructor
analytics route.

### Derive, do not store

If a value can be worked out from another value you already hold, work it out.

```ts
// Bad
const [items, setItems] = useState(rows);
const [count, setCount] = useState(rows.length);

// Good
const [items, setItems] = useState(rows);
const count = items.length;
```

### Prefer composition to configuration

A function that takes a `mode` flag and branches on it is two functions. So is
a component whose `variant` prop changes what it renders rather than how it
looks.

### Comment only the why

Name and extract until a comment is unnecessary. A comment earns its place for
a constraint, a decision, or a link to the ADR behind it.

### Pass the clock in

Take the time as an argument, and keep logic free of the clock, the database
and the network where you can. The refund window tests failed every night at
midnight until we did this.

## Tests

### Arrange tests through the module under test

Test setup calls the module's own functions. When the function you need does
not exist, add it to the module rather than inserting rows directly, so a
change to how the module stores its data leaves its tests alone.

### Do not mock what you own

Use the real module, or a fake that implements its interface.

## Accessibility

### Keep state and focus visible without colour

Pair every colour signal with text, an icon or a shape. Restyle the focus ring
if you must, but leave something visible.
