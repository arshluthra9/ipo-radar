'use client';

import { useMemo, useState } from 'react';

type LessonSection = { heading: string; paragraphs: string[]; bullets?: string[]; example?: string };
type Lesson = {
  category: string; title: string; level: string; sections: LessonSection[];
  videos: { title: string; channel: string; url: string; note: string }[];
  takeaways: string[]; question: string; answers: string[]; correct: number; explanation: string;
};

const lessons: Lesson[] = [
  {
    category: 'IPO Basics', title: 'What is an IPO?', level: 'Beginner',
    videos: [
      { title: 'What is an IPO? IPO Kya Hota Hai?', channel: 'Groww', url: 'https://www.youtube.com/watch?v=yz0Qo8cAKJM', note: 'A beginner-friendly overview of the Indian IPO process, issue types and key terms.' },
      { title: 'How Do IPOs Work in India?', channel: 'Drishti IAS', url: 'https://www.youtube.com/watch?v=sK5LeLsK_UA', note: 'A broader walkthrough covering SEBI, pricing, oversubscription and listing.' }
    ],
    sections: [
      { heading: 'A private company becomes a public company',
        paragraphs: [
          'An Initial Public Offering (IPO) is the process through which a company offers its shares to public investors for the first time and seeks admission to a stock exchange. Before an IPO, ownership is usually held by founders, employees, venture investors, private equity funds or other private shareholders. After listing, eligible investors can buy and sell the shares on the exchange, subject to market rules.',
          'An IPO is not simply a company putting a name on the stock market. It is a regulated fundraising and disclosure process. The company must publish detailed information about its business, finances, risks, promoters, use of funds and the terms of the issue. Investors use these disclosures to make an informed decision, although disclosure cannot remove the risk of loss.'
        ],
        example: 'Imagine a manufacturing company that has operated privately for 15 years. It wants money to build a new plant. It may issue new shares to investors through an IPO. If the issue succeeds and listing requirements are met, its shares can begin trading on NSE and/or BSE.'
      },
      { heading: 'Why do companies come to the market?',
        paragraphs: [
          'Companies may use an IPO to raise capital for expansion, repay borrowings, fund working capital, invest in research, acquire another business or meet general corporate needs. An IPO can also give early investors a route to sell some of their holdings, improve the company’s public profile and create a market price for its shares.',
          'These reasons are not equally attractive to an investor. Money raised for a clearly described growth project may have a different risk profile from an offer where a large part of the issue is an exit for existing shareholders. Read the objects of the issue in the offer document and compare them with the company’s actual funding needs.'
        ],
        bullets: ['Growth and capacity expansion', 'Debt repayment or reduction', 'Working capital and general corporate purposes', 'Partial exit for existing shareholders']
      },
      { heading: 'The basic IPO journey in India',
        paragraphs: [
          'A company appoints intermediaries such as merchant bankers, lawyers, auditors and registrars. It prepares a draft offer document and files it with SEBI where required. The regulator reviews disclosures; it does not certify that the company is a good investment or guarantee that the issue price is fair. After the applicable process, the company announces the price band, issue dates and other details.',
          'Investors apply during the subscription window through supported channels such as ASBA or UPI-enabled applications. After the issue closes, applications are reconciled and shares are allotted under the applicable rules. Successful applicants receive shares in their demat accounts; refunds or unblocking of funds happen for unsuccessful or partly successful applications. The shares then list and begin trading.'
        ],
        bullets: ['Draft offer document and regulatory review', 'Price band and issue dates announced', 'Applications and subscription', 'Basis of allotment and demat credit', 'Listing and exchange trading']
      },
      { heading: 'What an IPO does not tell you',
        paragraphs: [
          'A listing is not proof that a company is safe, profitable or attractively priced. A popular brand can be expensive. A heavily subscribed issue can fall after listing. A company with a long operating history can still face weak cash flows, customer concentration, litigation or governance concerns.',
          'Treat the IPO as an invitation to research a business, not as a signal to apply. Start with what the company sells, who pays it, how it earns cash, what could go wrong and what price is being asked. If you cannot explain the business and its major risks in plain language, you have more reading to do.'
        ]
      }
    ],
    takeaways: ['An IPO is a public share offer followed by exchange listing.', 'Fresh capital and shareholder exits are different uses of an IPO.', 'SEBI review is about disclosures and process, not an investment endorsement.', 'Listing gains are never guaranteed.'],
    question: 'What does an IPO allow a company to do?', answers: ['Guarantee profits to new investors', 'Offer shares to public investors and seek listing', 'Avoid publishing financial information', 'Fix its share price permanently'], correct: 1,
    explanation: 'An IPO is a public share offering and listing process. It does not guarantee returns or keep the market price fixed.'
  },
  {
    category: 'IPO Basics', title: 'Fresh Issue vs Offer for Sale', level: 'Beginner',
    videos: [
      { title: 'What is an IPO? — Fresh Issue vs OFS', channel: 'Groww', url: 'https://www.youtube.com/watch?v=yz0Qo8cAKJM&t=160s', note: 'Jump to the section explaining where fresh-issue and OFS money goes.' },
      { title: 'How Do IPOs Work in India?', channel: 'Drishti IAS', url: 'https://www.youtube.com/watch?v=sK5LeLsK_UA', note: 'Additional context on why companies and existing shareholders offer shares.' }
    ],
    sections: [
      { heading: 'Two different flows of money',
        paragraphs: [
          'An IPO can contain a fresh issue, an Offer for Sale (OFS), or a combination of both. The distinction is fundamental: in a fresh issue, the company creates and issues new shares, and the proceeds (after applicable expenses) go to the company. In an OFS, existing shareholders sell shares they already own. The sale proceeds go to those selling shareholders, not to the company.',
          'Both types can appear in the same IPO headline issue size. That headline number can therefore make an offer look like a large fundraising event even when a substantial portion is an exit by existing investors. Always separate the components before deciding what the issue means for the business.'
        ],
        example: 'Suppose an IPO is worth ₹1,000 crore: ₹600 crore fresh issue and ₹400 crore OFS. The company is raising ₹600 crore of new capital (before expenses); selling shareholders are offering ₹400 crore of their holdings.'
      },
      { heading: 'What a fresh issue changes',
        paragraphs: [
          'A fresh issue increases the number of shares outstanding. The company receives new capital, but existing shareholders’ percentage ownership is diluted unless they also participate. Whether that dilution is worthwhile depends on what the company does with the money and whether the investment earns an adequate return.',
          'Read the “objects of the issue” section. Check how much is allocated to capital expenditure, debt repayment, working capital and general corporate purposes. Ask whether the stated plan is specific, whether the company has the ability to execute it, and whether the expected benefits justify the dilution.'
        ],
        bullets: ['Company receives the issue proceeds, net of applicable expenses.', 'Share count generally increases, causing dilution.', 'The stated use of funds should be examined and tracked after listing.']
      },
      { heading: 'What an OFS tells you',
        paragraphs: [
          'An OFS lets existing holders sell some or all of their shares to public investors. It does not add fresh capital to the company. Sellers may include promoters, private equity funds, venture investors or other shareholders. Their reasons can vary: portfolio realisation, fund life-cycle needs, ownership restructuring or compliance with minimum public shareholding requirements.',
          'An OFS is not automatically a warning sign. Early investors may reasonably monetise part of a successful investment while continuing to hold a meaningful stake. But a large exit deserves context. Look at who is selling, how much they retain after the IPO, promoter holding, lock-in provisions and the company’s governance history.'
        ],
        bullets: ['The selling shareholder receives the proceeds.', 'The company does not receive OFS proceeds.', 'Study seller identity, post-issue holding and lock-in terms.']
      },
      { heading: 'How to compare the issue structure',
        paragraphs: [
          'Do not judge an IPO using the fresh-issue percentage alone. A company may have a legitimate reason to combine new capital with an OFS. Compare the size of the fresh issue with the company’s balance sheet, planned capital expenditure and cash generation. Compare the OFS with the seller’s remaining stake and stated rationale.',
          'Also remember that issue expenses, offer structure and shareholding details are disclosed in the offer document. Use the final prospectus and exchange filings rather than relying only on a short news headline or a social-media graphic.'
        ]
      }
    ],
    takeaways: ['Fresh issue proceeds go to the company; OFS proceeds go to selling shareholders.', 'Fresh issues usually increase the share count and dilute ownership.', 'An OFS is not automatically bad, but large exits need context.', 'Read the objects of the issue and post-IPO shareholding table.'],
    question: 'In a ₹1,000 crore IPO with ₹600 crore fresh issue and ₹400 crore OFS, how much is raised by the company through the fresh issue?', answers: ['₹1,000 crore', '₹400 crore', '₹600 crore', 'Nothing'], correct: 2,
    explanation: 'The ₹600 crore fresh issue is the company’s capital raise. The ₹400 crore OFS is sold by existing shareholders.'
  },
  {
    category: 'IPO Basics', title: 'How IPO Allotment Works', level: 'Beginner',
    videos: [
      { title: 'How to Invest in IPO? Step-by-Step IPO Application Guide', channel: 'Kotak Neo', url: 'https://www.youtube.com/watch?v=Jq7duN7p0-M', note: 'Explains applying through UPI or ASBA and what happens during allotment.' },
      { title: 'SEBI Investor Education: IPO Videos', channel: 'SEBI Investor', url: 'https://investor.sebi.gov.in/inv_aware_edu_videos.html', note: 'Official investor-awareness videos, including IPO application and ASBA topics.' }
    ],
    sections: [
      { heading: 'Application is not the same as allotment',
        paragraphs: [
          'When you submit an IPO application, you are requesting shares; you are not guaranteed to receive them. The final allotment depends on the issue structure, valid applications, investor category, demand and the applicable SEBI and exchange framework. In an oversubscribed category, demand exceeds the shares available, so some applicants may receive fewer shares or none.',
          'The retail individual investor category, non-institutional investor category and qualified institutional buyer category have separate allocation rules. Do not assume that a subscription figure in one category describes the odds in another. Read the category-wise subscription and the basis of allotment after the issue closes.'
        ]
      },
      { heading: 'A simplified retail example',
        paragraphs: [
          'Imagine a retail category has 1,000 lots available and 5,000 valid applicants each apply for one lot. There are more applicants than lots. Under the applicable process, allotment is determined using the prescribed basis, which can involve a computerised draw when minimum-lot allocation to all valid applicants is not possible. It is not a personal queue in which the earliest application automatically wins.',
          'Real allotment calculations can be more complex. Application size, number of valid applications, category allocation, technical rejections and the issue’s final subscription all matter. The example is only an illustration of why a high demand figure can mean a lower chance of receiving shares.'
        ],
        example: 'If 5,000 valid retail applicants compete for 1,000 minimum lots, there are not enough lots to give one to everyone. A valid application still may not receive an allotment.'
      },
      { heading: 'What happens after the issue closes?',
        paragraphs: [
          'The registrar and exchange systems reconcile bids, funds and investor details. The basis of allotment is finalised under the applicable rules and approved through the prescribed process. The registrar publishes the result. Allotted shares are credited to the successful applicant’s demat account; funds for unsuccessful applications are unblocked, while funds for successful applications are debited for the allotted amount.',
          'The exact timetable is announced for each issue and can change. Check the IPO’s official registrar page, exchange notices and company announcements. Avoid entering PAN, application number, bank details or other personal information on lookalike websites.'
        ],
        bullets: ['Check the official registrar named in the offer documents.', 'Use the correct PAN, application number or demat details on the official result page.', 'Verify demat credit and bank mandate status through your own provider.']
      },
      { heading: 'Common application mistakes',
        paragraphs: [
          'A duplicate application in the same PAN or category may be rejected under the applicable rules. Incorrect UPI mandate approval, insufficient funds, mismatched investor details, wrong category selection or an invalid demat account can also cause problems. Follow the application platform’s instructions and make sure the mandate is approved before its deadline.',
          'Do not apply from multiple accounts in someone else’s name unless that person is genuinely the applicant and understands the investment. Each investor should make their own decision, use their own valid details and understand that IPO shares can fall after listing.'
        ]
      }
    ],
    takeaways: ['Submitting a bid does not guarantee shares.', 'Categories have separate allocation rules.', 'Use the official registrar and exchange sources for results.', 'A valid application can still receive zero allotment when demand is high.'],
    question: 'If an IPO is heavily oversubscribed in the retail category, what does that generally mean for an individual applicant?', answers: ['All applicants get shares', 'Allotment is guaranteed to early applicants', 'Some valid applicants may receive no shares', 'The listing price is guaranteed to rise'], correct: 2,
    explanation: 'When demand exceeds the shares available, some valid applicants may not receive an allotment. Subscription does not guarantee listing gains.'
  },
  {
    category: 'Market Analysis', title: 'Understanding GMP', level: 'Intermediate',
    videos: [
      { title: 'What is Grey Market Premium (GMP)?', channel: 'Groww', url: 'https://www.youtube.com/watch?v=ohKdxHd6UVc', note: 'Explains GMP, grey-market terminology and why it is not an official listing price.' },
      { title: 'How to Analyse an IPO — GMP, Subscription and FOMO', channel: 'Rajan Kumar', url: 'https://rajankumar.in/videos/vb2syQsF_2Q?play=1', note: 'A practical checklist on why GMP and subscription should not replace research.' }
    ],
    sections: [
      { heading: 'What the grey market premium represents',
        paragraphs: [
          'Grey Market Premium (GMP) is an informal, unofficial indication quoted by some market participants for an IPO before its shares begin regular exchange trading. It is commonly described as the amount above the issue price at which an unlisted IPO application or expected share may be changing hands in an informal market. There is no single official exchange-wide GMP price.',
          'Because the grey market is outside the normal exchange trading framework, quotes can differ between sources, change quickly and be difficult to verify. There may be limited transparency about participants, volumes, transaction completion or the method used to collect a quote. A number displayed on a website should therefore be treated as an indicative report, not a tradable or guaranteed price.'
        ],
        example: 'If an IPO issue price is ₹100 and a website reports GMP of ₹25, that website is reporting an informal premium indication of ₹25. It is not saying NSE or BSE will list the share at ₹125.'
      },
      { heading: 'How people interpret the number',
        paragraphs: [
          'Some observers add the reported GMP to the issue price to calculate an implied listing indication. With a ₹100 issue price and ₹25 reported GMP, the arithmetic indication is ₹125, or 25% above the issue price. This is only a calculation based on the reported quote. It is not a forecast supported by an official market mechanism.',
          'The quote may rise or fall as subscription data, market sentiment, broader indices, news and perceived demand change. It can also be stale, selectively reported or exaggerated. A high GMP is not proof that the company is strong or that the IPO is attractively valued.'
        ]
      },
      { heading: 'How to use GMP responsibly',
        paragraphs: [
          'Use GMP, if at all, as one low-confidence sentiment signal alongside the company’s fundamentals, valuation, issue structure, financial statements, risk factors and market conditions. Compare multiple sources, note the time each quote was updated and look for large disagreements. If sources do not identify their update time or methodology, give the number very little weight.',
          'Do not use GMP as the only reason to apply, borrow money, increase an application or expect a particular listing price. The actual listing price is determined by exchange trading when the stock lists. It can be below, near or above the issue price regardless of what an unofficial quote suggested.'
        ],
        bullets: ['Check the timestamp and source of every quote.', 'Treat different websites’ numbers as reports, not verified trades.', 'Compare with valuation, financial quality and issue structure.', 'Never assume the implied price is the actual listing price.']
      },
      { heading: 'A quick calculation and its limits',
        paragraphs: [
          'Implied indication = issue price + reported GMP. Indicative premium percentage = reported GMP ÷ issue price × 100. These formulas only translate a reported number into arithmetic. They do not improve the reliability of the underlying quote.',
          'For example, an issue price of ₹150 and reported GMP of ₹30 gives an arithmetic indication of ₹180 and a reported premium of 20%. If the quote is stale or unreliable, the calculation is also unreliable. Always label it as unofficial and time-sensitive.'
        ]
      }
    ],
    takeaways: ['GMP is unofficial and does not come from NSE or BSE.', 'An implied listing price is arithmetic, not a forecast.', 'Quotes may be stale, inconsistent or unverifiable.', 'Never make an IPO decision using GMP alone.'],
    question: 'An IPO has an issue price of ₹100 and a website reports GMP of ₹20. What is the correct interpretation of ₹120?', answers: ['Guaranteed listing price', 'Official exchange price', 'Unofficial arithmetic indication only', 'Company’s buyback price'], correct: 2,
    explanation: '₹120 is simply ₹100 plus the reported unofficial GMP. Actual listing price is discovered through exchange trading.'
  },
  {
    category: 'Market Analysis', title: 'IPO Subscription Explained', level: 'Beginner',
    videos: [
      { title: 'How Do IPOs Work in India? — Oversubscription explained', channel: 'Drishti IAS', url: 'https://www.youtube.com/watch?v=sK5LeLsK_UA', note: 'Covers demand beyond available shares and the IPO allocation process.' },
      { title: 'What is an IPO? IPO Kya Hota Hai?', channel: 'Groww', url: 'https://www.youtube.com/watch?v=yz0Qo8cAKJM', note: 'Includes investor categories, subscription and allotment basics.' }
    ],
    sections: [
      { heading: 'What subscription measures',
        paragraphs: [
          'IPO subscription compares the number of shares investors bid for with the number of shares available in a particular category. If a category has bids for twice the shares available, it is described as subscribed 2 times. Subscription is usually reported separately for QIB, NII and retail categories because each category has its own allocation.',
          'Subscription is a measure of demand during the bidding period. It does not measure the quality of a company, the fairness of its valuation or the likely return after listing. It can change throughout the issue window, so always note whether a figure is from day one, the final day or a particular time.'
        ]
      },
      { heading: 'Know the investor categories',
        paragraphs: [
          'QIB means Qualified Institutional Buyers, a category that includes eligible institutional investors. NII means Non-Institutional Investors, often called the HNI category in market commentary; it includes eligible applications above the retail limit under the applicable rules. Retail Individual Investors are individuals applying within the retail investment limit. The exact categories, limits and allocation percentages should be checked in the current offer document and applicable rules.',
          'A combined subscription number can hide important differences. An IPO may have strong QIB demand but weak retail demand, or the reverse. Read the category-wise figures rather than treating the total subscription multiple as the whole story.'
        ],
        bullets: ['QIB: eligible institutional investors.', 'NII: non-institutional applications above the retail limit.', 'Retail: individual applications within the retail limit.']
      },
      { heading: 'What high and low subscription can—and cannot—tell you',
        paragraphs: [
          'High subscription may indicate strong demand at the offered price, but demand can be influenced by market conditions, issue size, investor sentiment, short-term trading expectations and the presence of anchor investors. It does not mean the company will grow, generate cash or trade above the issue price.',
          'Low subscription can indicate limited demand, but it should also be understood in context. The issue may be large, the sector may be out of favour, the valuation may be demanding or the market may be volatile. A low figure is a reason to investigate, not a complete investment conclusion.'
        ]
      },
      { heading: 'Read the numbers carefully',
        paragraphs: [
          'Compare category-wise subscription at consistent points in time and use exchange data or the official issue information where possible. Check whether the figures are provisional or final. Also review the number of applications, not just the total bid quantity, when thinking about retail allotment probability.',
          'A final subscription multiple is backward-looking: it tells you what bids were recorded by the close. It does not reveal what the market will pay after listing. Combine demand information with business analysis, financial statements, valuation, promoter background, issue structure and risk factors.'
        ]
      }
    ],
    takeaways: ['Subscription is demand divided by shares available in a category.', 'QIB, NII and retail figures should be read separately.', 'High subscription does not guarantee a positive listing.', 'Check timestamps and distinguish provisional from final data.'],
    question: 'An IPO is subscribed 10 times overall. What should you do before drawing a conclusion?', answers: ['Assume listing gains are certain', 'Check category-wise demand and company fundamentals', 'Ignore the offer document', 'Apply only because the number is high'], correct: 1,
    explanation: 'Overall subscription hides category differences and says little about business quality or valuation. Review the full picture.'
  },
  {
    category: 'Company Research', title: 'Reading an IPO Prospectus', level: 'Intermediate',
    videos: [
      { title: 'How do I Analyse IPOs? Top 10 Analysis Parameters', channel: 'CA Rachana Ranade', url: 'https://www.youtube.com/watch?v=tbc8zLcbW5Q&t=178s', note: 'Includes where to find and how to approach an IPO’s RHP and disclosures.' },
      { title: 'How to Analyse an IPO — 5-Step DRHP Checklist', channel: 'Rajan Kumar', url: 'https://rajankumar.in/videos/vb2syQsF_2Q?play=1', note: 'A focused checklist covering risk factors, financials and offer details.' }
    ],
    sections: [
      { heading: 'The prospectus is the primary research document',
        paragraphs: [
          'An IPO prospectus—such as the Red Herring Prospectus (RHP) and final prospectus—contains the company’s formal disclosures for the offer. It is lengthy because it covers the business, industry, financial statements, risks, promoters, management, material contracts, litigation, shareholding, issue terms and use of proceeds. It is not designed to be read like a marketing brochure.',
          'Start with the company’s own description of what it sells and how it earns revenue. Then test that description against the financial statements, customer and supplier concentration, segment information and risk disclosures. Pay attention to whether claims are supported by historical figures or are only management expectations.'
        ]
      },
      { heading: 'A practical reading order',
        paragraphs: [
          'First read the summary of the offer, objects of the issue and capital structure. This tells you how much is being raised, how much is fresh issue versus OFS, how the money is intended to be used and how ownership may change. Then read the business section to understand products, customers, facilities, distribution, competition and dependence on key relationships.',
          'Next review the risk factors before getting carried away by the growth story. Look for customer concentration, supplier dependence, geographic concentration, pending litigation, regulatory approvals, contingent liabilities, related-party transactions, dependence on key people and risks specific to the industry. Ask which risks could materially affect revenue, margins, cash flow or operations.'
        ],
        bullets: ['Offer summary, issue structure and objects', 'Business model, industry and competition', 'Risk factors and litigation', 'Promoters, management and related parties', 'Financial statements and auditor notes', 'Valuation, capital structure and shareholding']
      },
      { heading: 'Read the financial statements, not just the highlights',
        paragraphs: [
          'Review revenue, operating profit, profit after tax, borrowings, cash and cash equivalents, working capital and cash flow from operations across several years. Compare profit with operating cash flow. A company can report accounting profits while cash is tied up in receivables or inventory. Understand whether growth comes with rising debt or repeated equity funding.',
          'Read auditor qualifications, emphasis-of-matter paragraphs, restatements and changes in accounting policies. Check related-party balances and transactions. Look for unusually large receivables, inventory growth, contingent liabilities or dependence on a small number of customers. These are prompts for further investigation, not automatic proof of wrongdoing.'
        ]
      },
      { heading: 'Cross-check and keep a research note',
        paragraphs: [
          'Do not rely on one summary website. Cross-check the RHP and final prospectus on the official exchange or SEBI-related filing channels, company announcements and audited financial statements. Verify that the document you read is the latest version and that any price-band or issue detail has not changed.',
          'Write a short note in your own words: what the company does, why it needs capital, what could go right, what could go wrong, the three most important financial trends and what valuation implies. If the case only sounds convincing after repeating promotional phrases, the research is not complete.'
        ]
      }
    ],
    takeaways: ['Use the RHP and final prospectus as primary disclosure sources.', 'Read risk factors before relying on the growth story.', 'Compare reported profit with cash flow and working capital.', 'Cross-check summaries against official filings.'],
    question: 'Which section is most useful for understanding how fresh issue proceeds are intended to be used?', answers: ['Objects of the issue', 'Glossary only', 'Cover page artwork', 'Registrar contact details'], correct: 0,
    explanation: 'The objects of the issue section explains the stated purposes for the fresh issue proceeds.'
  },
  {
    category: 'Company Research', title: 'Understanding IPO Valuation', level: 'Intermediate',
    videos: [
      { title: 'How do I Analyse IPOs? Top 10 Analysis Parameters', channel: 'CA Rachana Ranade', url: 'https://www.youtube.com/watch?v=tbc8zLcbW5Q&t=1199s', note: 'Jump to the valuation section, then compare the method with the chapter.' },
      { title: 'How to Analyse an IPO — 5-Step DRHP Checklist', channel: 'Rajan Kumar', url: 'https://rajankumar.in/videos/vb2syQsF_2Q?play=1', note: 'Connects IPO valuation with peer comparison, financials and issue risks.' }
    ],
    sections: [
      { heading: 'A good company can still be an expensive IPO',
        paragraphs: [
          'Valuation is the relationship between the price investors are asked to pay and the economic performance, assets, cash flows and prospects of the business. A strong company is not automatically a good investment at every price. If expectations are already very high in the issue price, even a successful business may deliver disappointing returns if it does not meet those expectations.',
          'The first task is to understand the business and choose relevant measures. A profitable manufacturer may be assessed using earnings and enterprise value metrics. A bank or financial institution may require measures such as price-to-book and return on equity. A fast-growing company with low or negative earnings may need a different approach, but that does not make valuation optional.'
        ]
      },
      { heading: 'Common valuation measures',
        paragraphs: [
          'Price-to-Earnings (P/E) compares the share price with earnings per share. A higher P/E means investors are paying more for each rupee of current earnings. It may be justified by stronger growth or returns, but it also leaves less room for disappointment. Check whether earnings are sustainable and whether one-off gains distort the number.',
          'Price-to-Book (P/B) compares market value with the accounting value of net assets and is often considered for financial businesses. Enterprise Value to EBITDA (EV/EBITDA) compares the value of the business, including debt, with a measure of operating earnings before certain expenses. No ratio works in isolation; accounting differences, debt, capital intensity and business models matter.'
        ],
        bullets: ['P/E: price relative to earnings.', 'P/B: price relative to book value.', 'EV/EBITDA: enterprise value relative to operating earnings before interest, tax, depreciation and amortisation.']
      },
      { heading: 'Choose peers carefully',
        paragraphs: [
          'A peer comparison is useful only when the businesses are genuinely comparable. Look for similarities in products, customers, geography, size, margins, growth, capital intensity and risk. Comparing a small, rapidly growing niche company with a large diversified leader can produce a misleading conclusion if the differences are not explained.',
          'Use more than one peer and compare both valuation and business quality. A company trading at a discount may deserve that discount because it has lower margins, higher debt, weaker cash conversion or greater customer concentration. A premium may be justified by stronger returns or growth, but it still needs evidence.'
        ]
      },
      { heading: 'A repeatable valuation checklist',
        paragraphs: [
          'Calculate or verify the post-issue share count and use the relevant earnings period. Be careful about annualising a short period or comparing consolidated figures with standalone figures. Consider debt and cash when using enterprise value. Compare the IPO valuation with listed peers and with the company’s own historical performance where available.',
          'Finally, write down what must go right for the valuation to make sense. What revenue growth, margin, return on capital or cash generation is implied? What happens if growth slows or costs rise? A valuation is not a single magic ratio; it is a set of expectations. Your job is to understand those expectations and the risk that they may not be met.'
        ]
      }
    ],
    takeaways: ['Business quality and investment price are separate questions.', 'Choose valuation measures suited to the business model.', 'Peer comparisons must account for differences in growth, margins and risk.', 'Ask what future performance is already implied by the issue price.'],
    question: 'Why can a high-quality company still be a poor investment at the IPO price?', answers: ['Because quality never matters', 'Because the price may already assume unrealistic future growth', 'Because all IPOs are overpriced', 'Because P/E always predicts a fall'], correct: 1,
    explanation: 'Even a strong business can disappoint investors if the offer price already reflects expectations that it cannot meet.'
  }
];

const categories = ['All Lessons', 'IPO Basics', 'Market Analysis', 'Company Research'];
const wordCount = (lesson: Lesson) => lesson.sections.flatMap(s => [...s.paragraphs, ...(s.bullets ?? []), ...(s.example ? [s.example] : [])]).join(' ').trim().split(/\s+/).length;
const readingTime = (lesson: Lesson) => Math.max(2, Math.ceil(wordCount(lesson) / 180));

export default function LearnPage() {
  const [category, setCategory] = useState('All Lessons');
  const [selected, setSelected] = useState<number | null>(null);
  const [answer, setAnswer] = useState<number | null>(null);
  const filtered = useMemo(() => lessons.map((lesson, index) => ({ ...lesson, index })).filter(lesson => category === 'All Lessons' || lesson.category === category), [category]);
  const activeLesson = selected === null ? null : lessons[selected] ?? null;
  const currentPosition = selected === null ? -1 : filtered.findIndex(lesson => lesson.index === selected);
  const openLesson = (index: number) => { setSelected(index); setAnswer(null); };
  const closeLesson = () => { setSelected(null); setAnswer(null); };
  const changeLesson = (direction: -1 | 1) => {
    if (selected === null) return;
    const next = filtered[currentPosition + direction];
    if (next) { setSelected(next.index); setAnswer(null); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  };

  return (
    <main className="min-h-screen radar-interior radar-content radar-learn bg-[#f7f6f1] px-4 py-8 sm:px-6 sm:py-12 text-[#20251f]">
      <div className="mx-auto max-w-7xl">
        <section className="learn-hero mb-12">
          <div className="learn-hero-copy">
            <div className="learn-kicker"><span className="learn-kicker-dot" /> THE INVESTOR&apos;S FIELD GUIDE <span className="learn-kicker-line" /></div>
            <h1>Know the market.<br /><em>Before you enter it.</em></h1>
            <p>Real IPO concepts, explained without the jargon. Learn how issues work, read the signals, and spot the risks before making a decision.</p>
            <div className="learn-hero-bottom"><span><b>07</b> in-depth lessons</span><i /><span><b>03</b> learning paths</span><i /><span>Beginner to intermediate</span></div>
          </div>
          <div className="learn-hero-visual" aria-hidden="true">
            <div className="learn-visual-top"><span>IPO RADAR / LEARN</span><span>FIELD NOTES 001—007</span></div>
            <div className="learn-orbit learn-orbit-one" /><div className="learn-orbit learn-orbit-two" />
            <div className="learn-visual-mark">01<span> / 03</span></div>
            <div className="learn-visual-title">Read between<br /><em>the numbers.</em></div>
            <div className="learn-visual-chart"><svg viewBox="0 0 420 130" role="presentation" preserveAspectRatio="none">
              <defs><linearGradient id="learnChartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#a8d5a9" stopOpacity=".34"/><stop offset="100%" stopColor="#a8d5a9" stopOpacity="0"/></linearGradient></defs>
              <path d="M0 105 C35 96 43 81 75 87 S120 104 151 72 S202 80 230 51 S277 68 306 34 S365 48 420 8 L420 130 L0 130Z" fill="url(#learnChartFill)"/>
              <path d="M0 105 C35 96 43 81 75 87 S120 104 151 72 S202 80 230 51 S277 68 306 34 S365 48 420 8" fill="none" stroke="#b5dfb5" strokeWidth="3" strokeLinecap="round"/>
            </svg></div>
            <div className="learn-visual-bottom"><span>KNOWLEDGE IS YOUR EDGE</span><span>↗</span></div>
            <div className="learn-floating-note"><b>LESSON 04</b><span>Understanding<br/>GMP</span><small>IN-DEPTH GUIDE</small></div>
          </div>
        </section>

        <section className="learn-stats mb-14 grid gap-5 md:grid-cols-3">
          <div className="rounded-2xl border border-[#dce8df] bg-white p-6 shadow-[0_6px_20px_rgba(30,75,44,0.04)]"><p className="text-xs font-bold uppercase tracking-wider text-[#28734d]">Learning paths</p><p className="mt-3 text-3xl font-black">03</p><p className="mt-1 text-sm text-[#686b62]">Core subjects</p></div>
          <div className="rounded-2xl border border-[#dce8df] bg-white p-6 shadow-[0_6px_20px_rgba(30,75,44,0.04)]"><p className="text-xs font-bold uppercase tracking-wider text-[#28734d]">Available lessons</p><p className="mt-3 text-3xl font-black">{lessons.length}</p><p className="mt-1 text-sm text-[#686b62]">Substantive learning guides</p></div>
          <div className="rounded-2xl border border-[#dce8df] bg-white p-6 shadow-[0_6px_20px_rgba(30,75,44,0.04)]"><p className="text-xs font-bold uppercase tracking-wider text-[#28734d]">Total reading</p><p className="mt-3 text-3xl font-black">{lessons.reduce((sum, lesson) => sum + readingTime(lesson), 0)} min</p><p className="mt-1 text-sm text-[#686b62]">Estimated at 180 words per minute</p></div>
        </section>

        <div className="mb-7"><p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">YOUR CURRICULUM</p><h2 className="mt-2 text-2xl font-bold">Build your IPO research skills.</h2></div>
        <div className="learn-filters mb-7 flex flex-wrap gap-2" aria-label="Lesson categories">
          {categories.map(item => <button key={item} type="button" onClick={() => { setCategory(item); closeLesson(); }} aria-pressed={category === item} className={`border px-4 py-2 text-sm font-semibold transition ${category === item ? 'border-[#28734d] bg-[#28734d] text-white' : 'border-[#deded4] bg-white text-[#686b62] hover:border-[#16a34a]'}`}>{item}</button>)}
        </div>

        {activeLesson && selected !== null ? (
          <article className="learn-reader rounded-2xl border border-[#dce8df] bg-white p-5 shadow-[0_8px_28px_rgba(30,75,44,0.05)] sm:p-7 md:p-10">
            <button type="button" onClick={closeLesson} className="mb-8 text-sm font-semibold text-[#28734d] hover:underline">← Back to all lessons</button>
            <div className="flex flex-wrap items-center gap-3 text-xs font-bold uppercase tracking-[2px] text-[#28734d]"><span>{activeLesson.category}</span><span aria-hidden="true">·</span><span>{wordCount(activeLesson).toLocaleString()} words</span><span aria-hidden="true">·</span><span>{readingTime(activeLesson)} min read</span></div>
            <h2 className="mt-4 text-3xl font-black sm:text-4xl">{activeLesson.title}</h2>
            <div className="mt-4 flex flex-wrap items-center gap-3"><span className="border border-[#deded4] px-3 py-1 text-xs text-[#686b62]">{activeLesson.level}</span><span className="text-xs text-[#77796f]">Lesson {currentPosition + 1} of {filtered.length}</span></div>
            <div className="mt-9 max-w-4xl space-y-9">
              {activeLesson.sections.map((section, index) => <section key={section.heading} className="border-b border-[#eeede5] pb-8 last:border-0">
                <p className="mb-3 text-xs font-bold uppercase tracking-[.18em] text-[#28734d]">PART {String(index + 1).padStart(2, '0')}</p>
                <h3 className="mb-4 text-xl font-bold sm:text-2xl">{section.heading}</h3>
                <div className="space-y-4 text-[15px] leading-8 text-[#55594f]">{section.paragraphs.map((paragraph, i) => <p key={i}>{paragraph}</p>)}</div>
                {section.example && <div className="mt-5 rounded-xl border border-[#dce8df] bg-[#f1f6ef] p-5"><p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#28734d]">Worked example</p><p className="text-sm leading-7 text-[#435348]">{section.example}</p></div>}
                {section.bullets && <ul className="mt-5 list-disc space-y-2 pl-5 text-sm leading-7 text-[#435348]">{section.bullets.map(item => <li key={item}>{item}</li>)}</ul>}
              </section>)}
            </div>
            <section className="mt-7 rounded-2xl bg-[#183d2b] p-6 text-white sm:p-8">
              <p className="text-xs font-bold uppercase tracking-[.18em] text-[#b8dfb5]">Keep these in mind</p><h3 className="mt-2 text-2xl font-bold">Key takeaways</h3>
              <ul className="mt-5 space-y-3 text-sm leading-7 text-[#e2eee3]">{activeLesson.takeaways.map(item => <li key={item} className="flex gap-3"><span className="text-[#b8dfb5]">✓</span><span>{item}</span></li>)}</ul>
            </section>
            <section className="mt-8 rounded-2xl border border-[#dce8df] bg-white p-6 sm:p-8">
              <p className="text-xs font-bold uppercase tracking-[.18em] text-[#28734d]">Watch &amp; learn</p>
              <h3 className="mt-2 text-2xl font-bold">Videos for this chapter</h3>
              <p className="mt-2 text-sm leading-6 text-[#686b62]">Selected resources that go deeper into this topic. Videos open on their original publisher&apos;s website.</p>
              <div className="mt-5 grid gap-3 md:grid-cols-2">
                {activeLesson.videos.map(video => <a key={video.url} href={video.url} target="_blank" rel="noopener noreferrer" className="group rounded-xl border border-[#e3e9df] bg-[#fbfcf9] p-4 transition hover:border-[#28734d] hover:bg-[#f1f6ef]">
                  <div className="flex items-start gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e4f0e5] text-[#28734d]">▶</span><div className="min-w-0"><p className="font-bold leading-6 text-[#20251f] group-hover:text-[#28734d]">{video.title}</p><p className="mt-1 text-xs font-semibold text-[#28734d]">{video.channel}</p></div></div>
                  <p className="mt-3 text-sm leading-6 text-[#686b62]">{video.note}</p>
                  <p className="mt-4 text-xs font-bold text-[#28734d]">Watch video ↗</p>
                </a>)}
              </div>
            </section>
            <section className="mt-8 rounded-2xl border border-[#dce8df] bg-[#fbfcf9] p-6 sm:p-8">
              <p className="text-xs font-bold uppercase tracking-[.18em] text-[#28734d]">Check your understanding</p><h3 className="mt-2 text-xl font-bold">{activeLesson.question}</h3>
              <div className="mt-5 grid gap-3">{activeLesson.answers.map((option, index) => <button key={option} type="button" onClick={() => setAnswer(index)} className={`rounded-xl border p-4 text-left text-sm transition ${answer === index ? index === activeLesson.correct ? 'border-[#28734d] bg-[#edf5ef] text-[#1e5938]' : 'border-[#c66b5b] bg-[#fff2ef] text-[#8d4035]' : 'border-[#e0e7dd] bg-white text-[#4e5a50] hover:border-[#28734d]'}`}><span className="mr-3 font-bold">{String.fromCharCode(65 + index)}.</span>{option}</button>)}</div>
              {answer !== null && <div className={`mt-5 rounded-xl p-4 text-sm leading-7 ${answer === activeLesson.correct ? 'bg-[#edf5ef] text-[#24583a]' : 'bg-[#fff2ef] text-[#8d4035]'}`}><strong>{answer === activeLesson.correct ? 'Correct.' : 'Not quite.'}</strong> {activeLesson.explanation}</div>}
            </section>
            <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#deded4] pt-6">
              <button type="button" onClick={() => changeLesson(-1)} disabled={currentPosition <= 0} className="rounded-full border border-[#dce8df] bg-white px-5 py-3 text-sm font-semibold text-[#24583a] transition hover:border-[#16a34a] hover:bg-[#edf5ef] disabled:cursor-not-allowed disabled:opacity-40">← Previous lesson</button>
              <button type="button" onClick={() => changeLesson(1)} disabled={currentPosition === filtered.length - 1} className="rounded-full bg-[#28734d] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#205d3e] disabled:cursor-not-allowed disabled:opacity-40">Next lesson →</button>
            </div>
            <p className="mt-6 text-xs leading-6 text-[#77796f]">Educational material only. This lesson is not a recommendation to apply for or invest in any IPO.</p>
          </article>
        ) : (
          <div className="learn-grid grid gap-4 md:grid-cols-2">
            {filtered.map(lesson => <button key={lesson.index} type="button" onClick={() => openLesson(lesson.index)} className="learn-card rounded-2xl border border-[#dce8df] bg-white p-5 text-left shadow-[0_6px_20px_rgba(30,75,44,0.04)] transition hover:border-[#16a34a] sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3"><span className="text-xs font-bold uppercase tracking-wider text-[#28734d]">{lesson.category}</span><span className="text-xs text-[#77796f]">{readingTime(lesson)} min · {wordCount(lesson).toLocaleString()} words</span></div>
              <h3 className="mt-5 text-xl font-bold">{lesson.title}</h3>
              <p className="mt-3 text-sm leading-7 text-[#686b62]">{lesson.sections[0].paragraphs[0].slice(0, 150)}…</p>
              <div className="mt-5 flex items-center justify-between border-t border-[#eeede5] pt-4"><span className="text-xs text-[#686b62]">{lesson.level}</span><span className="text-sm font-bold text-[#28734d]">Read chapter ↗</span></div>
            </button>)}
          </div>
        )}
        <p className="mt-8 text-xs leading-6 text-[#77796f]">IPO RADAR learning materials are for general education and do not constitute financial advice. Reading times are estimates based on lesson word counts.</p>
      </div>
    </main>
  );
}
