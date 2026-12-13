// Content of the docs page (/docs): projects, discussions, the FAQ and the rules and legal documents. The people
// (Maintainers and Catalysts) live in lib/legion.ts. Plain strings only; `backticks` mark a Discord channel name. British spelling,
// no dashes. The legal text is a DRAFT written for edith and has not been reviewed by a lawyer.

import { brand } from "./brand";
import { JOIN_HOURS, JOIN_LIVE, INVITE_ONLY, MIN_DISCORD_DAYS, MIN_GITHUB_DAYS } from "./join/constants";

/** The account age rule, stated in words, only when one is set. */
const ageParts = [
  MIN_DISCORD_DAYS ? `your Discord account must be at least ${MIN_DISCORD_DAYS} days old` : "",
  MIN_GITHUB_DAYS ? `your GitHub account must be at least ${MIN_GITHUB_DAYS} days old` : "",
].filter(Boolean);
const ageRule = ageParts.length ? `To keep fake accounts out, ${ageParts.join(" and ")}. If you are a real person with a newer account, ask a Core member for an exception.` : "";

export type Clause = { title: string; body: string[] };

export type LegalDoc = {
  id: string;
  label: string;
  title: string;
  summary: string;
  clauses: Clause[];
};

export const docsMeta = {
  title: "The edith docs",
  subtitle: "What members have shipped, where the conversation happens, and the rules and terms that keep it fair.",
  updated: "21 September 2026",
  draftNotice:
    "The rules and legal documents below are a draft. They were written for edith and have not yet been reviewed by a lawyer. Until they are, read them as a statement of how edith intends to work, not as legal advice.",
};

export const projects = {
  id: "projects",
  label: "Top projects",
  status: "Nothing here yet",
  title: "What members have shipped",
  intro:
    "The first projects will be listed here once they ship. Every project credits the people who helped build it, and the strongest launch under the edith name.",
  empty: {
    title: "Your project here",
    text: "Post it in `ship-it` with a demo and credit the people who helped.",
  },
  slots: 3,
  demoDay: "Demo Day is a monthly stage session where shipped projects get shown live. The first date is yet to be announced.",
};

export const discussions = {
  id: "discussions",
  label: "Discussions",
  title: "Where the conversation happens",
  intro: "Everything lives in Discord, sorted by what you came to do. These are the places to start.",
  channels: [
    { channel: "brainstorm", hub: "Ideas", text: "Pitch an idea and get real feedback before you write a line." },
    { channel: "find-a-team", hub: "Team up", text: "Say what you need and find a crew. Any stack." },
    { channel: "wip", hub: "Build", text: "Keep a build log. A demo beats a deck." },
    { channel: "rubber-duck", hub: "Help", text: "Talk it through. Someone has hit the same wall." },
    { channel: "rfcs", hub: "Feedback", text: "Formal proposals, where Maintainers vote in the open." },
    { channel: "ship-it", hub: "Show off", text: "Share what you shipped, with credit for the people who helped." },
    { channel: "apply-here", hub: "Membership", text: "Tell Core what you have been building." },
    { channel: "touch-grass", hub: "Hangout", text: "For when you need a break from building." },
  ],
  rfcs: "Open RFCs: none yet. Formal proposals go to `rfcs`, where Maintainers vote and Core carries out the result.",
};

export const faq = {
  id: "faq",
  label: "FAQ",
  title: "Frequently asked questions",
  items: [
    {
      q: "Who is edith for?",
      a: "Developers, designers and technologists of any level: students, professionals, founders and freelancers. Web2, Web3, AI and everything else. It is stack-agnostic on purpose.",
    },
    ...(JOIN_LIVE
      ? [
          {
            q: "What happens when I join?",
            a: INVITE_ONLY ? "Open your email invitation, join Discord and return to the same browser. Connect Discord and GitHub and complete your profile. Public listing is optional." : `You get a message on Discord with a link to a short Catalyst form. You sign in with Discord and with GitHub, so we know both accounts are really yours, then fill it in. Complete it within ${JOIN_HOURS} hours of joining to stay in the community. If it is not completed in time, you are removed from the server automatically and can join again. Each person has one entry. The form is private; being shown on the Legion page is a separate, optional tick.`,
          },
        ]
      : []),
    {
      q: "What is a Catalyst?",
      a: "A member who has finished onboarding. Catalysts have full access to every public channel: chat, ask, pitch, build and show off.",
    },
    {
      q: "How do I become a Maintainer?",
      a: "You do not apply. After 30+ days as a Catalyst with steady work (pull requests merged into edith's repositories, helping people, shipping something), Friday suggests you and the founder approves each promotion. Sign in through Become a Catalyst so your GitHub is confirmed and your work can be seen. You are told directly when you are promoted.",
    },
    {
      q: "What can Maintainers do?",
      a: "Maintainers are the permanent members who keep edith running. They vote on RFCs, lead teams, and can take client work or launch a venture under the edith name.",
    },
    {
      q: "What is Core?",
      a: "Core is the mediators of the edith community. Core approves Maintainer applications, carries out the result of a vote, and takes the serious moderation cases and appeals.",
    },
    {
      q: "How are decisions made?",
      a: "Anyone can suggest by opening a feature request. Formal proposals go to `rfcs`, where Maintainers vote in the open. Core then carries out the result.",
    },
    {
      q: "Is there a token, a DAO or anything on-chain?",
      a: "No. There is no token, treasury or on-chain governance. Decisions are made by people in the community, in the open.",
    },
    {
      q: "Will anyone from edith DM me?",
      a: "Not to ask for keys or payments, ever. If someone claims to be from edith and asks, it is not us.",
    },
    {
      q: "Can I run my startup under edith?",
      a: "Maintainers can. Ask the founder in the private Maintainers channel. If it is approved, you can say you operate under edith on your own site. The terms are in Operating under edith below.",
    },
    {
      q: "Can I hire someone through edith?",
      a: "Maintainers can take client work under the edith name. You can book an intro call with edith, and the Maintainer who pitches to you or takes your project on is your main contact. The terms are in Working with edith below.",
    },
    {
      q: "What happens on Demo Day?",
      a: "It is a monthly stage session where shipped projects get shown live. The first date is yet to be announced.",
    },
    {
      q: "Where is edith based?",
      a: `edith is run from ${brand.location}. The community is online and open to anyone.`,
    },
  ],
};

const contact = `Questions about this document can be sent to ${brand.email}.`;
const law =
  "These terms are governed by the laws of India. If a disagreement cannot be settled by talking it through in good faith for 30 days, it goes to arbitration under the Arbitration and Conciliation Act, 1996, before a sole arbitrator, conducted in English. Subject to that, the courts of India have exclusive jurisdiction.";

export const rules: LegalDoc = {
  id: "rules",
  label: "Community rules",
  title: "Community rules",
  summary: "Be good to people, credit the people who helped, and never scam anyone.",
  clauses: [
    {
      title: "Be decent",
      body: [
        "Treat people with respect. Disagree with ideas, not with people. No harassment, hate, threats or sharing of other people's private details.",
      ],
    },
    {
      title: "Build in the open and credit people",
      body: [
        "Share real work, ask for feedback plainly and give straight answers kindly. When someone helped you, say so.",
      ],
    },
    {
      title: "No scams",
      body: [
        "No phishing, fake giveaways, pump schemes or anything that asks people for keys, seed phrases or payments. Nobody from edith will DM you for keys or payments. If someone does, it is not us, so report them.",
      ],
    },
    {
      title: "No spam and no raids",
      body: [
        "No invite links, mass mentions, repeated adverts or unsolicited DMs to promote something. AutoMod blocks spam, scams, invite links and mention raids automatically.",
      ],
    },
    {
      title: "Keep it legal",
      body: [
        "Do not share pirated software, malware, stolen data or anything that breaks someone else's rights or the law of India. If you are not sure whether you can post something, ask a moderator first.",
      ],
    },
    {
      title: "Use the right place",
      body: [
        "Pitches go in `brainstorm`, teams in `find-a-team`, work in progress in `wip`, finished projects in `ship-it`, and proposals in `rfcs`. It keeps the server useful for everyone.",
      ],
    },
    ...(JOIN_LIVE
      ? [
          {
            title: "Finish your Catalyst form",
            body: [
              INVITE_ONLY ? "Open the invitation within seven days. Complete your form in that browser within two days of opening the invitation." : `When you join, you get a short Catalyst form by direct message, or a ping in the welcome channel if your messages are closed. Complete it within ${JOIN_HOURS} hours of joining to stay in the community. If it is not completed in time, you are removed from the server automatically. You can join again with the link on the site.`,
              "The form is private: your answers go to the mediators (Core). Being shown on the public Legion page is a separate, optional tick.",
            ],
          },
          {
            title: "One person, one entry",
            body: [
              "Each person has one Catalyst entry. Your GitHub account and your Discord account are linked to it, and neither can be used for another entry. Do not make extra accounts to get around this, and do not use a name that passes you off as edith, its staff or a Maintainer.",
              "If you have lost an account and need to start again, ask a Core member.",
              ...(ageRule ? [ageRule] : []),
            ],
          },
        ]
      : []),
    {
      title: "If a rule is broken",
      body: [
        "Everyone passes rules screening on the way in. AutoMod may act on its own. Moderators can delete a message, warn, mute, remove or ban, depending on how serious it is. Serious cases go to Core. You can appeal by messaging a Core member, and Core's decision is final, subject to the law.",
        "To report a problem, message a moderator or a Core member.",
      ],
    },
  ],
};

export const terms: LegalDoc = {
  id: "terms",
  label: "Terms of use",
  title: "Terms of use",
  summary: "How you may use the edith website and community.",
  clauses: [
    {
      title: "About these terms",
      body: [
        "These terms apply to the edith website and to the edith community on Discord (together, edith). By using either, you agree to them. If you do not agree, please do not use edith.",
        `edith is run from ${brand.location} by its founder, ${brand.founder}. The details of the legal entity will be added here once they are confirmed.`,
      ],
    },
    {
      title: "Who can take part",
      body: [
        "You must be 18 or older. Give accurate information, keep your Discord account secure and remember you are responsible for what you post. Discord's own terms and guidelines also apply to you.",
      ],
    },
    {
      title: "Roles",
      body: [
        "Everyone who joins is a Catalyst. Maintainers are members who earned the role, and Core, the community's mediators, carries out community decisions. Roles do not make anyone an employee, partner or agent of edith or of each other.",
      ],
    },
    {
      title: "Your content and your work",
      body: [
        "You keep ownership of what you make and post. You give edith a non-exclusive, worldwide, royalty-free licence to display what you post publicly (for example a project shared in `ship-it`) to run and promote the community, and to credit you when we do.",
        "If you build with others, agree who owns what between yourselves, ideally in writing. edith does not claim ownership of member projects.",
      ],
    },
    {
      title: "The edith name",
      body: [
        "The edith name, logo and the design of this site belong to edith. Do not use them in a way that suggests you are edith or that edith endorses you. Only a Maintainer approved under Operating under edith may say they operate under the edith name.",
      ],
    },
    {
      title: "Acceptable use",
      body: [
        "Follow the Community rules. Do not use the website or the community unlawfully, attack or overload the website, scrape it in bulk, or pretend to be edith or its people.",
      ],
    },
    {
      title: "No tokens, no money, no investment advice",
      body: [
        "edith has no token, treasury or on-chain governance, and does not take deposits or investments. Nothing on the website or in the community is an offer of securities or financial, legal or tax advice. Nobody from edith will ask you for keys or payments over DM.",
      ],
    },
    {
      title: "Other services",
      body: [
        "edith relies on other services such as Discord, GitHub and Calendly (used to book calls), and links to other sites. They have their own terms and privacy practices, and edith is not responsible for them.",
      ],
    },
    {
      title: "Availability and changes",
      body: [
        "We try to keep edith running but cannot promise it will always be available or free of errors. We may change, pause or end any part of it.",
      ],
    },
    {
      title: "No guarantees",
      body: [
        "edith is provided as it is. Advice and feedback from members is their own opinion, and edith does not guarantee any result from taking part.",
      ],
    },
    {
      title: "Limit of liability",
      body: [
        "To the extent the law allows, edith and its founder are not liable for indirect or consequential loss, or for loss of profit or data. Our total liability for any claim is limited to the amount you paid to edith for the thing the claim is about, which for the free community is nothing. Nothing in these terms limits any liability that the law does not allow to be limited.",
      ],
    },
    {
      title: "Leaving and removal",
      body: [
        "You can leave at any time. We can warn, mute, remove or ban you if you break the Community rules or these terms.",
        ...(JOIN_LIVE && !INVITE_ONLY ? [`If you do not complete the Catalyst form within ${JOIN_HOURS} hours of joining, you are removed from the server automatically. You can join again.`] : []),
      ],
    },
    {
      title: "Changes to these terms",
      body: [
        "We may update these terms. The date at the top of this page shows the latest version. If you keep using edith after a change, you accept the new version.",
      ],
    },
    { title: "Governing law and disputes", body: [law] },
    { title: "Contact", body: [contact] },
  ],
};

export const privacy: LegalDoc = {
  id: "privacy",
  label: "Privacy policy",
  title: "Privacy policy",
  summary: "What personal data edith handles, why, and the rights you have over it.",
  clauses: [
    {
      title: "Who is responsible",
      body: [
        `edith, run from ${brand.location} by ${brand.founder}, decides why and how your personal data is used (in the language of the Digital Personal Data Protection Act, 2023, the Data Fiduciary). This policy follows that Act, the Information Technology Act, 2000 and the rules made under it.`,
        `For any privacy question or complaint, contact ${brand.founder} at ${brand.email}.`,
      ],
    },
    {
      title: "This website",
      body: [
        "We use no advertising or analytics tools. Our host may keep standard request logs to keep the site running. Short-lived cookies keep your invitation and sign-ins together. The invitation session lasts up to two days and the sign-in session up to three hours. Your tab can restore your profile draft until the form expires. Consent choices are excluded from drafts.",
        "When you join the waitlist, we store your encrypted email address, signup time, source page and delivery status in Upstash Redis. Gmail sends a verification email and, once confirmed, a launch invitation. A hashed IP counter limits repeated requests for ten minutes. Cloudflare Turnstile checks for automated signups. We delete unconfirmed signups seven days after the confirmation link expires. Use the link in either email to leave before activation. Once you join, we remove the encrypted address from the waitlist. Only a coded signup identifier, status and dates remain there. For removal after joining, contact us above.",
        "The fonts are served from this site itself, so no third party is involved in showing them. The profile pictures of Maintainers and Catalysts are loaded from GitHub, so your browser contacts GitHub's servers when you view them. The Discord button, the booking link and the profile links take you to other sites (Discord, Calendly, GitHub and personal portfolios), which have their own privacy policies.",
      ],
    },
    {
      title: "People listed on this site",
      body: [
        "The Legion page shows the name, username, picture and website link from a person's public GitHub profile (and a Discord username if they gave one), and only for people who asked to be listed. GitHub is the source of that information, so changing it on GitHub changes it here within a day.",
        `To change or remove a listing, tell ${brand.founder} in the Discord or write to ${brand.email}, and it will be taken down.`,
      ],
    },
    ...(JOIN_LIVE
      ? [
          {
            title: "The Catalyst form",
            body: [
              `To become a Catalyst you complete a short form on this site. You sign in with Discord, which gives us only your Discord user ID, username and display name, and we check that you are in the server. You then sign in with GitHub, to confirm the GitHub account is yours. We read only its public profile (its ID, username, display name and the date it was created), never your email, your code or anything private, and we cancel the GitHub sign-in straight afterwards. The form then asks for the name to call you, the areas you build in, an optional website, an optional one line about what you are building, and whether you agree to be shown on the public Legion page.`,
              "We use it to welcome you as a Catalyst, to confirm you are a real person with one entry, to let the mediators (Core) know who is in the community, and, only if you tick the box, to show you on the Legion page. Your answers are posted in a private Discord channel that only the mediators can see. If you tick the box for the Legion page, what you typed for it (your name, GitHub username, areas, website, X handle and one line) is also stored on this website so it can be shown. To make sure each person has one entry, the website keeps a one-way code of your Discord ID and of your GitHub ID in a small database (not the IDs themselves), so one GitHub account cannot be used twice. It also keeps one small record that links your Discord ID to your GitHub username, with the name you gave, the date you became a Catalyst and whether you chose to be listed, so the community's bot (Friday) can look at your public GitHub work and the mediators can consider you for promotion to Maintainer. For the same reason the website may keep a short note of good work you did (a credit note, written by a mediator) and a record of where you stand (suggested, not yet, or promoted). Someone who is already a Catalyst can use the same form to set up or change their Legion profile.",
              `Discord, GitHub, our hosting provider and our database provider (Upstash) carry the sign-ins, the messages and the one-way codes. If you do not complete the form within ${JOIN_HOURS} hours, you are removed from the server automatically and can join again. To see, correct or delete your answers, your one-way codes, your member record, your credit notes or your promotion record, or to be taken off the Legion page, write to ${brand.email} or message a Core member. You can also take yourself off the Legion page by signing in again and unticking the box.`,
            ],
          },
        ]
      : []),
    {
      title: "The Discord community",
      body: [
        "When you join the server, Discord shares your username, user ID, roles, join date and what you post with us and with other members. Messages in public channels are visible to everyone in the server, so post accordingly.",
        "Moderators and AutoMod may process your messages to remove spam, scams and rule breaking.",
      ],
    },
    {
      title: "If you contact us or work with edith",
      body: [
        "If you apply to be a Maintainer, ask to work under the edith name, or contact us or a Maintainer about a project, we use the details you send us (such as your name, links and email) to reply, assess your request and carry out the work.",
      ],
    },
    {
      title: "Why we use your data",
      body: [
        "We use it to run and moderate the community, keep it safe, deal with applications and enquiries, and meet our legal duties. We rely on your consent, given by joining and posting or by getting in touch, and on other uses that the law allows, such as complying with a legal obligation. You can withdraw consent at any time, which may mean you can no longer take part.",
      ],
    },
    {
      title: "Who we share it with",
      body: [
        "Only with the services that help us run edith (such as Discord and our hosting provider), with Maintainers who work with you on something you asked for, and with authorities when the law requires. We do not sell personal data.",
      ],
    },
    {
      title: "Where it is stored",
      body: [
        "Discord and other providers may store data outside India. We only use providers that we reasonably believe protect it, and we follow any restriction the Government of India places on transfers to particular countries.",
      ],
    },
    {
      title: "How long we keep it",
      body: [
        "Messages stay until you, a moderator or Discord deletes them. Details you send us are kept only as long as needed for the reason you sent them, or as the law requires.",
        ...(JOIN_LIVE ? ["Your Catalyst form answers, your one-way codes and your member record (your Discord ID linked to your GitHub username), any credit notes about your work and your promotion record are kept while you are a member, and deleted when you ask."] : []),
      ],
    },
    {
      title: "Your rights",
      body: [
        "You can ask us for a summary of the personal data we hold about you and how it is used, ask us to correct, complete or update it, and ask us to erase it. You can also nominate someone to exercise these rights for you if you die or cannot act, and you can make a complaint about how your data is handled.",
        `Email ${brand.email}. We aim to reply within 30 days. If we have not resolved your complaint, you may complain to the Data Protection Board of India once it is in operation.`,
      ],
    },
    {
      title: "Security",
      body: [
        "We use reasonable safeguards, but no system is perfectly secure. If a breach affects your personal data, we will tell you and the authorities as the law requires.",
      ],
    },
    {
      title: "Age",
      body: [
        "edith is for people aged 18 or over. We do not knowingly handle the personal data of children, and we will remove it if we learn that we do.",
      ],
    },
    {
      title: "Changes",
      body: [
        "If we change how we handle data, for example by adding analytics to the website, we will update this policy first and change the date at the top of the page.",
      ],
    },
  ],
};

export const clients: LegalDoc = {
  id: "clients",
  label: "Working with edith",
  title: "Working with edith",
  summary: "For customers. Terms for a project that a Maintainer takes on under the edith name.",
  clauses: [
    {
      title: "How these terms fit",
      body: [
        "These terms sit alongside the written quote or agreement for your project. If the two disagree, the written agreement for your project wins.",
      ],
    },
    {
      title: "Who you work with",
      body: [
        "An introductory call booked through this site is with edith. The Maintainer who pitched to you, or who takes your project on, leads it and is your main contact, and may bring in others to help. The founder oversees work done under the edith name and may join where needed.",
      ],
    },
    {
      title: "Scope, price and timeline",
      body: [
        "These are agreed in writing before work starts, and any change is agreed in writing too. Prices are shown before tax. GST and other taxes are added where the law requires them.",
      ],
    },
    {
      title: "Payment",
      body: ["You pay as set out in the quote. If a payment is late, the work may be paused until it is received."],
    },
    {
      title: "What we need from you",
      body: [
        "Give the content, access and feedback you agreed to, on time. You confirm that you own, or are allowed to use, anything you give us.",
      ],
    },
    {
      title: "Who owns the work",
      body: [
        "When you have paid in full, you own the final deliverables made for you. Third-party and open-source parts stay under their own licences, and the Maintainer keeps their own tools and know-how, which you may use as part of the deliverables. Until payment in full, the work remains the Maintainer's.",
        "The Maintainer and edith may show the finished work in their portfolio unless you tell them in writing, before work starts, that it must stay private.",
      ],
    },
    {
      title: "Confidentiality",
      body: [
        "Each side keeps the other's non-public information confidential, and shares it only with people who need it for the project or where the law requires.",
      ],
    },
    {
      title: "Care, not guarantees",
      body: [
        "The work is done with reasonable skill and care. We do not guarantee particular business results, and we are not responsible for third-party services outside our control.",
      ],
    },
    {
      title: "Limit of liability",
      body: [
        "Our total liability for any claim is limited to the fees you paid for the work the claim is about, and we are not liable for indirect or consequential loss. Nothing here limits any liability that the law does not allow to be limited.",
      ],
    },
    {
      title: "Ending a project",
      body: ["Either side can end a project with written notice. You pay for the work done up to that point."],
    },
    { title: "Governing law and disputes", body: [law] },
    { title: "Contact", body: [contact] },
  ],
};

export const operating: LegalDoc = {
  id: "operating",
  label: "Operating under edith",
  title: "Operating under edith",
  summary: "For Maintainers. The terms for working or launching a venture under the edith name.",
  clauses: [
    {
      title: "Who can ask",
      body: [
        "A Maintainer in good standing can ask the founder, in the private Maintainers channel, for approval to work or launch a venture under the edith name. The founder decides each request separately and may say no.",
      ],
    },
    {
      title: "What approval gives you",
      body: [
        "A personal, non-exclusive, non-transferable licence, which the founder can revoke, to say that your venture or work operates under edith, in the way agreed when you were approved (the wording, where you use it and whether you may use the logo). Nothing more.",
      ],
    },
    {
      title: "What it does not give you",
      body: [
        "You have no authority to sign contracts for edith or bind it. You are not an employee, partner or agent of edith. You may not give anyone else permission to use the name, or use it for anything else.",
      ],
    },
    {
      title: "You are independent",
      body: [
        "You run your own venture and work. You are responsible for your own contracts, customers, taxes (including GST registration where it is required), insurance and legal compliance. Do not present edith as responsible for your work.",
      ],
    },
    {
      title: "Standards",
      body: [
        "Work honestly. Be straight with customers about scope, price and timing. Follow the Community rules and these terms. Do not make misleading claims about customers, results or your team, and credit the people who help you.",
      ],
    },
    {
      title: "Customer introductions and meetings",
      body: [
        "You may share the edith site when you pitch. A meeting a customer books through the site goes to the Maintainer who pitched to them. That Maintainer runs the meeting and may add others. Work for a customer is subject to Working with edith.",
      ],
    },
    {
      title: "Money",
      body: [
        "Any fee or revenue share between you and edith is agreed in writing with the founder before you start using the name. None is assumed.",
      ],
    },
    {
      title: "Ownership",
      body: [
        "You own your venture and the work you make. edith owns its name, logo and site, and any goodwill built up by using the name belongs to edith.",
      ],
    },
    {
      title: "Ending",
      body: [
        "Either side can end the arrangement with written notice. The founder can end it straight away for a serious breach, such as misleading customers, unlawful conduct or harm to edith. When it ends, stop using the name and remove references to edith from your site and materials within 14 days, or straight away if it ended for a serious breach. Contracts you already signed with customers continue between you and them, and you must not present them as edith's.",
      ],
    },
    {
      title: "Compensation",
      body: [
        "You will compensate edith and its founder for any claim, loss or cost that arises from your work or from your breaking these terms.",
      ],
    },
    { title: "Governing law and disputes", body: [law] },
    { title: "Contact", body: [contact] },
  ],
};

export const legalDocs: LegalDoc[] = [rules, terms, privacy, clients, operating];

/** Sticky navigation: community sections first, then rules and legal documents. */
export const docsNav = [
  { group: "Community", items: [projects, discussions, faq].map((s) => ({ id: s.id, label: s.label })) },
  { group: "Rules and legal", items: legalDocs.map((d) => ({ id: d.id, label: d.label })) },
];
