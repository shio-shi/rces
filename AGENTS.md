<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep avatar wear recency in a per-user browser storage history through `avatar-recents`; this preserves ordering without changing avatar save or ownership rules.
- Keep avatar category menus separate from the editor's equipment logic so hover, keyboard, and touch navigation share the same filters.
- Calculate profile RAP from owned copies, not unique catalog items; reuse the same ownership-filtered equipped IDs for the profile avatar and worn-item list to keep both views consistent.
- Use the catalog variant of ItemCard for unframed shop listings; preserve the default card on other collection pages.
- Persist item visibility in items.hidden and filter public catalog discovery before limiting results; preserve direct item access and ownership queries so hiding never removes owned items.
