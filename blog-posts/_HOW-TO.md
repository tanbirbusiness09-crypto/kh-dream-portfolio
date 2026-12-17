# How to add a blog post

1. Create a file here named like `iqama-renewal-rules.md` (small letters, numbers, dashes). That name becomes the address: khratul.com/blog/iqama-renewal-rules
2. Start it with:

       ---
       title: Post title
       description: One or two sentences for Google and the blog list
       date: 2026-12-16
       lang: bn
       image: /images/leadership-meeting.webp
       ---

3. Write the post below that. `## ` is a heading, `### ` a smaller heading, `- ` a list item, `**bold**`, `[text](https://link)`, `![description](/images/photo.webp)`.
4. Run `npm run build:blog`. It writes the pages into blog/ and adds them to sitemap.xml.

A file with `draft: true` at the top, or a name starting with _, is not published.
