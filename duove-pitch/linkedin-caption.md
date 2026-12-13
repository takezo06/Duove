I was broke, and my girlfriend deserved a gift. So I built her one.

As a computer science student, I didn't have the budget for something expensive, but I did have the skills to build something personal. Duove started as a gift for the two of us: a shared journal where we write each other love letters (with a song, a photo and a bouquet, delivered like real mail), answer one question a day (neither of us sees the other's answer until we've both replied), share a cycle tracker, and keep a board of what we're craving.

It also became the most valuable learning experience of my degree so far. Building a real product for a real user, end to end, taught me more than any single course.

Key takeaways:

1. Start with the user, then the stack. Every feature maps to a habit that relationship research links to closer couples. Grounding product decisions in evidence made prioritization much easier.
2. Keep the architecture simple. React and TypeScript on the frontend, Supabase for Postgres, authentication and realtime updates, and serverless edge functions as the only backend, with every input validated at the API boundary.
3. Version your database. Every schema change is a migration, mirrored in one schema file, so any environment can be rebuilt from source.
4. Build a design system before building more screens. One documented spec for color, type, spacing and states, plus shared UI components. Consistency scales; one-off styling doesn't.
5. Accessibility is a requirement, not a feature. Visible focus states, semantic labels, reduced-motion support, and never relying on color alone.
6. Privacy by design. When you handle sensitive data like cycle tracking, consent management, clear policies and partner-controlled sharing are non-negotiable.
7. Test against realistic scenarios. A mocked preview environment let me check every screen as a new, returning or unpaired user without touching production data.
8. Treat the launch as part of the product. This video was built in code with Remotion, using an open-source voice model run locally, at zero cost.

The biggest lesson: constraints drive creativity. Having no budget pushed me to build, and building pushed me to learn.

Try it at duove.vercel.app

Research behind the features: Algoe, Gable & Maisel (2010), Personal Relationships; Laurenceau, Barrett & Rovine (2005), Journal of Family Psychology; Ussher & Perz (2017), PLOS ONE; Maisel & Gable (2009), Psychological Science; Ogolsky & Bowers (2013), Journal of Social and Personal Relationships.
