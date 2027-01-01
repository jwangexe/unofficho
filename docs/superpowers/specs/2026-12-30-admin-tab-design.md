# Admin tab and privileges

Approved by the author on 30 December 2026.

## Why

The suggestions inbox, stats and review pages exist but are hidden, and only the owner can open the first two. The author
wants to give people they trust some of these tools, and to control who has which.

## Approaches

- **Separate grants per tool on the account (chosen).** Reuses the owner flag and reviewer levels; one new column.
- **Named roles** (moderator, analyst…). Fewer ticks, but every new mix of tools needs a new role.
- **Sharing the owner's password.** No work, but it opens everything and cannot be taken from one person.

## Design

- **Privileges:** `suggestions` and `stats` (`users.privileges`), and review levels (`users.review_levels`, as before).
- **Super admin:** the existing `users.admin` flag. Has every tool, and alone grants and removes them. Cannot be granted from
  the page: only with the owner's password (`/api/admin/claim`) or in the database. No email address is in the code.
- **Server:** every request is checked against the database, so a removal counts from the next request.
- **Admin tab:** a sixth tab, for accounts with at least one tool. `/admin` has a card for each; `/admin/people` is for super
  admins. The account granted must exist and have a confirmed email.
- **Privacy page:** says that people the author chooses may see suggestions and totals.

## Not included

Reviewers still cannot mark a question reviewed. No log of who read what. The owner's password still works.
