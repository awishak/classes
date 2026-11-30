// COMM 118 final project: each topic a student wrote, sorted into one of the
// five example areas on the preferences sheet (EXAMPLES_118 in model.js).
// Andrew, 2026-11-30, asked for the class's topics by area. The sorting is
// Claude's reading of each topic, done that morning, and his to correct: move
// a line from one list to another. A topic is found by the start of its
// words, so a student's later edit to the end of a line keeps its place. A
// topic that is in no list shows to the instructor alone, under no area.
export const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
const SORTED = [
  [
    "Identity and nation",
    [
      "Language barriers and cross cultural communication on teams"
    ]
  ],
  [
    "Gender",
    [
      "Ilona Maher, social media and the culture of women's rugby",
      "How are female athletes potrayed in sports media-",
      "How do portrayals of female athletes in media impact how much their performance is valued by audiences/society?",
      "How does unequal treatment of men's and women's sports influence athletes' sense of belonging, value, and inclusion at both the collegiate & professional level?",
      "Is the transgenders moral permissible to play in the game?"
    ]
  ],
  [
    "Politics and power",
    [
      "How do financial barriers in youth sports affect athletes opportunities, identify, and communication with coaches and teammates?",
      "How has the introduction of NIL opportunities shifted the balance of power in collegiate athletics, and how does it affect athletes' relationships with their universities, coaches, and teammates?",
      "Who holds the power in college sports now that atheltes can get paid?",
      "Why are pro athletes able to compete in college sports now?",
      "NIL and the balance of power"
    ]
  ],
  [
    "Media and fans",
    [
      "How commercialization and social media has changed the spectacle of 'Dancing With the Stars'",
      "How has social media and commercialization changed the image of 'Dancing With the Stars'?",
      "Tunnel walk fashion and the athlete as a style figure",
      "How a loud student section changes a high school lacrosse team",
      "How has athletes' direct communication with fans through platforms like Instagram changed the relationship between professional athletes and their audiences?",
      "The Dallas Cowboys Cheerleaders and spectacle",
      "How fan expectations shape the way athletes handle emotion",
      "How does the divide between dance as \"entertainment\" and dance as a \"competitive sport\" change the way dancers are judged, trained, and valued?",
      "How do the Dallas Cowboys Cheerleaders function as a \"sport spectacle\" that turns elite female athleticism into a polished commercial brand?",
      "How do sports highlight clips shape what fans think happened during a game?",
      "Fantasy football leagues and what keeps friends in them",
      "Stadium and broadcast ads that change for each viewer",
      "How do athletes survive a massive public choke?"
    ]
  ],
  [
    "Teams",
    [
      "Regret messaging from dance teachers and coaches",
      "Positive and negative messaging in a fitness class",
      "How can athletes question a coach’s decision while keeping trust and respect?",
      "High fives, touch and trust between teammates",
      "How can swimmers know whether a teammate needs encouragement or space after a bad race?",
      "What should a coach say during a timeout?",
      "Why does anxiety take the fun out of sports?",
      "Which type of power is most effective?",
      "How do bad apples effect a team? How do coaches recruit for team culture?",
      "Negative messaging from coaches in competitive cheer",
      "How athletes talk about mental health with coaches and teammates",
      "How does negative messaging from coaches in competitive cheer affect athletes' confidence, motivation, and mental well-being?",
      "The silent visual language of teams that have played together for years",
      "Tennis players, mental health and competing without teammates",
      "Constant criticism in gymnastics and why athletes quit",
      "Talking about mental health without losing an edge in competition",
      "Star treatment and how teammates talk to each other",
      "How can coaches create an environment where athletes feel safe asking for help without being seen as weak?",
      "How can coaches adapt communication to different athletes personalities and circumstances while still building a cohesive team?",
      "How do personal goals and playing time affect communication and team culture in college soccer?",
      "How does frustration spread between teammates during a soccer game, and how does it affect team performance?",
      "How does the way teammates react to mistakes affect a player's confidence and performance during a soccer game?",
      "Cliques inside a team and whether they help or hurt",
      "Losing seasons that come before a dynasty",
      "Nick Saban's postgame interviews as messages to his players",
      "How role players come to accept their roles?",
      "How does leading by example help football players earn respect and power within their team?",
      "Can a football team with strong chemistry outperform a more talented team with poor chemistry?",
      "How can coaches use communication to keep role players motivated when they receive less playing time?",
      "The balance of ability and power within the team?",
      "How 'favoritism' impacts motivational climate and mental health in 'Dance Moms'.",
      "How coaching your peers affects team culture",
      "Nonverbal signals teams use to hide plays from opponents",
      "How do abusive/toxic coaching methods impact the players' intrinsic motivation?",
      "How does the role of a captain and their communication style impact team cohesion?",
      "\"Who actually gets blamed when a team falls apart? (Scapegoat)",
      "What happens to injured players in a \"Next Man Up\" culture?",
      "Abusive and topic coaches in sports-what is the effect abusive coaches have on the athlete's view of themselves?",
      "how important is a captain to a team's success?",
      "What helps win more nba championships, team chemistry or star power?",
      "How do different coaching styles impact team chemistry and overall success?",
      "How does roster and staff turnover impact a college basketball team's culture and its connection to the fanbase?"
    ]
  ]
];
const KEY = 60;
const byStart = new Map(SORTED.flatMap(([area, list]) => list.map(t => [norm(t).slice(0, KEY), area])));
export const AREAS_118 = SORTED.map(([area]) => area);
export const areaOf = (topic) => byStart.get(norm(topic).slice(0, KEY)) || "";
