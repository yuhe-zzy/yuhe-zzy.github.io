// get the ninja-keys element
const ninja = document.querySelector('ninja-keys');

// add the home and posts menu items
ninja.data = [{
    id: "nav-bio",
    title: "Bio",
    section: "Navigation",
    handler: () => {
      window.location.href = "/";
    },
  },{id: "nav-publications",
          title: "Publications",
          description: "Conference papers and working papers by Yu He.",
          section: "Navigation",
          handler: () => {
            window.location.href = "/papers/";
          },
        },{id: "nav-curriculum-vitae",
          title: "Curriculum Vitae",
          description: "Yu He&#39;s education, research experience, honors, and awards.",
          section: "Navigation",
          handler: () => {
            window.location.href = "/cv/";
          },
        },{id: "post-google-gemini-updates-flash-1-5-gemma-2-and-project-astra",
        
          title: 'Google Gemini updates: Flash 1.5, Gemma 2 and Project Astra <svg width="1.2rem" height="1.2rem" top=".5rem" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg"><path d="M17 13.5v6H5v-12h6m3-3h6v6m0-6-9 9" class="icon_svg-stroke" stroke="#999" stroke-width="1.5" fill="none" fill-rule="evenodd" stroke-linecap="round" stroke-linejoin="round"></path></svg>',
        
        description: "We’re sharing updates across our Gemini family of models and a glimpse of Project Astra, our vision for the future of AI assistants.",
        section: "Posts",
        handler: () => {
          
            window.open("https://blog.google/technology/ai/google-gemini-update-flash-ai-assistant-io-2024/", "_blank");
          
        },
      },{id: "post-displaying-external-posts-on-your-al-folio-blog",
        
          title: 'Displaying External Posts on Your al-folio Blog <svg width="1.2rem" height="1.2rem" top=".5rem" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg"><path d="M17 13.5v6H5v-12h6m3-3h6v6m0-6-9 9" class="icon_svg-stroke" stroke="#999" stroke-width="1.5" fill="none" fill-rule="evenodd" stroke-linecap="round" stroke-linejoin="round"></path></svg>',
        
        description: "",
        section: "Posts",
        handler: () => {
          
            window.open("https://medium.com/@al-folio/displaying-external-posts-on-your-al-folio-blog-b60a1d241a0a?source=rss-17feae71c3c4------2", "_blank");
          
        },
      },{id: "news-starting-fall-2025-i-will-join-northwestern-university-s-computer-science-theory-group-as-a-phd-student",
          title: 'Starting Fall 2025, I will join Northwestern University’s Computer Science Theory Group as...',
          description: "",
          section: "News",},{id: "news-our-paper-how-sampling-shapes-llm-alignment-from-one-shot-optima-to-iterative-dynamics-was-selected-for-an-oral-presentation-at-the-econometric-society-interdisciplinary-frontiers-esif-conference-on-economics-and-ai-ml-2026",
          title: 'Our paper How Sampling Shapes LLM Alignment: From One-Shot Optima to Iterative Dynamics...',
          description: "",
          section: "News",},{id: "news-our-paper-how-sampling-shapes-llm-alignment-from-one-shot-optima-to-iterative-dynamics-was-selected-as-a-highlight-at-the-symposium-on-foundations-of-responsible-computing-forc-2026",
          title: 'Our paper How Sampling Shapes LLM Alignment: From One-Shot Optima to Iterative Dynamics...',
          description: "",
          section: "News",},{id: "news-our-paper-the-complexity-of-tullock-contests-was-accepted-to-ec-2026",
          title: 'Our paper The Complexity of Tullock Contests was accepted to EC 2026.',
          description: "",
          section: "News",},{id: "news-i-will-attend-forc-at-harvard-from-june-3-5-and-esif-at-cornell-from-june-16-17",
          title: 'I will attend FORC at Harvard from June 3-5 and ESIF at Cornell...',
          description: "",
          section: "News",},{id: "news-our-paper-check-please-verifiably-fair-clustering-was-accepted-to-the-3rd-workshop-on-social-choice-and-learning-algorithms-at-ijcai-2026",
          title: 'Our paper Check, Please: Verifiably Fair Clustering was accepted to the 3rd Workshop...',
          description: "",
          section: "News",},{id: "news-our-paper-check-please-verifiably-fair-clustering-was-accepted-to-aaai-2027",
          title: 'Our paper Check, Please: Verifiably Fair Clustering was accepted to AAAI 2027.',
          description: "",
          section: "News",},{
        id: 'social-email',
        title: 'email',
        section: 'Socials',
        handler: () => {
          window.open("mailto:%59%75%48%65%32%30%33%30@%75.%6E%6F%72%74%68%77%65%73%74%65%72%6E.%65%64%75", "_blank");
        },
      },{
        id: 'social-github',
        title: 'GitHub',
        section: 'Socials',
        handler: () => {
          window.open("https://github.com/yuhe-zzy", "_blank");
        },
      },{
        id: 'social-orcid',
        title: 'ORCID',
        section: 'Socials',
        handler: () => {
          window.open("https://orcid.org/0009-0003-1183-1838", "_blank");
        },
      },{
        id: 'social-scholar',
        title: 'Google Scholar',
        section: 'Socials',
        handler: () => {
          window.open("https://scholar.google.com/citations?user=Bex7Ma4AAAAJ", "_blank");
        },
      },{
      id: 'light-theme',
      title: 'Change theme to light',
      description: 'Change the theme of the site to Light',
      section: 'Theme',
      handler: () => {
        setThemeSetting("light");
      },
    },
    {
      id: 'dark-theme',
      title: 'Change theme to dark',
      description: 'Change the theme of the site to Dark',
      section: 'Theme',
      handler: () => {
        setThemeSetting("dark");
      },
    },
    {
      id: 'system-theme',
      title: 'Use system default theme',
      description: 'Change the theme of the site to System Default',
      section: 'Theme',
      handler: () => {
        setThemeSetting("system");
      },
    },];
