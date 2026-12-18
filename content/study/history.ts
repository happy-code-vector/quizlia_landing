import type { StudyPage } from "./pages"

// Facts checked against two sources each. Fact tables: QuizliAI Shorts/scripts/2026-11-16-<slug>-facts.md
export const historyPages: StudyPage[] = [
  {
    slug: "french-revolution-causes",
    alias: "frenchrev",
    status: "live",
    title: "Causes of the French Revolution",
    subject: "History",
    context:
      "The French Revolution is usually dated from 1789. France was close to bankruptcy. Government debt grew partly because France had helped the American Revolution. Bad harvests added to the hardship. The king called the Estates-General to meet on May 5, 1789. The Third Estate, which spoke for the commoners, wanted more power. Historians debate which cause mattered most.",
    flashcards: [
      { q: "What money problem pushed France toward revolution?", a: "The government was close to bankruptcy. Its debt grew partly from helping the American Revolution." },
      { q: "What was the Third Estate?", a: "The commoners. They were most of the people, and they wanted more power in the Estates-General." },
      { q: "Do historians agree on one cause of the French Revolution?", a: "No. Historians debate the exact causes and which mattered most." },
    ],
    followUps: [
      {
        q: "What were the main causes of the French Revolution?",
        a: "No official list exists, but historians often name five causes: government debt, an unfair tax system, Enlightenment ideas, food shortages, and the king's weak response. The government was close to bankruptcy. Nobles and clergy paid few taxes. Writers challenged royal power. Bad harvests raised bread prices. Historians still debate which cause mattered most.",
      },
      {
        q: "How did the three estates cause unrest in France?",
        a: "France split its people into three estates, and the system gave the Third Estate the heaviest burden and the least power. The First Estate was the clergy, and the Second Estate was the nobles. Both had many tax exemptions. The Estates-General voted by estate, so the Third Estate could be outvoted. It demanded votes by head, and on June 17, 1789, it declared itself the National Assembly.",
      },
      {
        q: "How did Enlightenment ideas help cause the French Revolution?",
        a: "Enlightenment thinkers taught that power should rest on reason and the consent of the people, not on birth, and those ideas gave reformers a way to challenge the monarchy. Writers such as Voltaire, Rousseau and Montesquieu criticized absolute rule, church privilege and unequal laws. Their ideas shaped the Declaration of the Rights of Man and of the Citizen in August 1789. Historians debate how much ideas mattered compared with money problems.",
      },
    ],
    quiz: [
      { q: "Which event helped push the French government into debt?", options: ["Its help for the American Revolution", "The Louisiana Purchase", "The Industrial Revolution", "The Cuban Missile Crisis"], answer: 0, why: "French support for the American Revolution left the government close to bankruptcy." },
      { q: "When was the Estates-General set to meet in 1789?", options: ["January 1", "July 4", "May 5", "December 25"], answer: 2, why: "The king called the Estates-General to meet on May 5, 1789." },
      { q: "Who made up the Third Estate?", options: ["Kings and queens", "Church leaders", "Nobles", "The commoners"], answer: 3, why: "The Third Estate was the commoners, who were most of the people." },
    ],
  },
  {
    slug: "cuban-missile-crisis",
    alias: "cubacrisis",
    status: "live",
    title: "Cuban Missile Crisis",
    subject: "History",
    context:
      "In October 1962, the United States and the Soviet Union came close to war. On October 14, a U-2 spy plane photographed Soviet missile sites in Cuba. On October 22, President Kennedy ordered a naval quarantine of Cuba. On October 28, Soviet leader Khrushchev agreed to remove the missiles. In return, the United States promised not to invade Cuba. It also secretly agreed to remove missiles from Turkey.",
    flashcards: [
      { q: "How did the United States find the missile sites?", a: "A U-2 spy plane photographed them on October 14, 1962." },
      { q: "What did Kennedy order on October 22, 1962?", a: "A naval quarantine of Cuba. He told the nation about it on television." },
      { q: "What did each side promise to end the crisis?", a: "The Soviets agreed to remove the missiles. The United States promised not to invade Cuba and secretly agreed to remove missiles from Turkey." },
    ],
    followUps: [
      {
        q: "Why did the Soviet Union put missiles in Cuba?",
        a: "The Soviet Union wanted to protect Cuba and to shift the nuclear balance with the United States. In April 1961, the Bay of Pigs invasion by CIA-trained Cuban exiles failed, and Cuba's leader Fidel Castro feared another attack. Soviet leader Khrushchev also faced American missiles in Turkey and Italy, and the United States had far more long-range nuclear weapons. Historians generally agree that several motives mixed together.",
      },
      {
        q: "How close did the Cuban Missile Crisis come to nuclear war?",
        a: "It came very close, and many historians see October 27, 1962, as the most dangerous day. That day, a Soviet missile shot down an American U-2 over Cuba and killed its pilot, Major Rudolf Anderson. Also that day, American ships dropped practice depth charges on a Soviet submarine, B-59, whose officers considered using a nuclear torpedo. Officer Vasili Arkhipov is often credited with arguing against it.",
      },
      {
        q: "What were the US missiles in Turkey, and why did they matter?",
        a: "They were Jupiter missiles, American medium-range nuclear missiles based in Turkey, close enough to reach Soviet cities. Khrushchev saw them as a threat. During the crisis, the United States secretly agreed to remove them, as part of the deal that ended it. The missiles were removed in 1963, and the Turkey part of the deal stayed secret for many years.",
      },
    ],
    quiz: [
      { q: "What type of plane photographed the missile sites?", options: ["B-52", "U-2", "F-16", "SR-71"], answer: 1, why: "A U-2 spy plane took the photos on October 14, 1962." },
      { q: "On what date did Khrushchev agree to remove the missiles?", options: ["October 14", "October 22", "November 20", "October 28"], answer: 3, why: "Khrushchev agreed to remove the missiles on October 28." },
      { q: "What did the United States promise in return?", options: ["Not to invade Cuba", "To leave the United Nations", "To end all trade", "To give Cuba money"], answer: 0, why: "Kennedy promised the United States would not invade Cuba." },
    ],
  },
  {
    slug: "industrial-revolution",
    alias: "indrev",
    status: "live",
    title: "Industrial Revolution",
    subject: "History",
    context:
      "The Industrial Revolution began in Britain in the 18th century. Before it, most goods were made by hand at home or in small workshops. New machines, such as the spinning jenny and the power loom, made cloth faster. James Watt improved the steam engine. Factories replaced home work, and cities grew fast. Historians debate the exact dates. They also debate why it began in Britain.",
    flashcards: [
      { q: "Where did the Industrial Revolution begin?", a: "In Britain, in the 18th century." },
      { q: "Name two machines that sped up making cloth.", a: "The spinning jenny and the power loom." },
      { q: "What changed about where people worked?", a: "Factories replaced much of the work done at home and in small workshops. Cities grew fast." },
    ],
    followUps: [
      {
        q: "Was the Industrial Revolution good or bad?",
        a: "It was both, and historians weigh the gains and the harms differently. Over the long run, it raised output and living standards and created new jobs and goods. In the early decades, many workers faced long hours, low pay and dangerous factories. Children worked in mills, and fast-growing cities were crowded and dirty. Later reforms, such as Britain's Factory Act of 1833, limited child labor in textile mills.",
      },
      {
        q: "What were the first, second, third and fourth industrial revolutions?",
        a: "Each one is a wave of change in technology and work. The first, starting in 18th-century Britain, used steam power and machines to make cloth. The second, in the late 1800s and early 1900s, brought steel, electricity and assembly-line mass production. The third, in the late 1900s, brought computers and automation. The fourth is a newer term for artificial intelligence, robotics and connected devices. Dates vary by source.",
      },
      {
        q: "When was the Industrial Revolution in the United States?",
        a: "The United States began to industrialize in the 1790s and grew much faster after the Civil War. Early textile mills opened in New England, such as Samuel Slater's mill in Rhode Island and the Lowell mills in Massachusetts. After 1865, railroads, steel and electricity spread, and factories and big cities grew. Historians date these phases in different ways.",
      },
    ],
    quiz: [
      { q: "Which country was first to industrialize?", options: ["France", "Japan", "Britain", "Russia"], answer: 2, why: "The Industrial Revolution began in Britain in the 18th century." },
      { q: "Who greatly improved the steam engine?", options: ["Eli Whitney", "James Watt", "Samuel Morse", "Isaac Newton"], answer: 1, why: "James Watt greatly improved the steam engine." },
      { q: "Which statement is true?", options: ["Historians debate the exact dates", "Everyone agrees on one start year", "Cities got smaller", "Factories began in homes"], answer: 0, why: "Historians use different dates for the start and for the main period." },
    ],
  },
  {
    slug: "causes-of-the-american-revolution",
    alias: "amrev",
    status: "live",
    title: "Causes of the American Revolution",
    subject: "History",
    context:
      "Britain won the French and Indian War but owed a large debt. Parliament then taxed the colonies, including the Stamp Act of 1765. Colonists protested taxation without representation. In December 1773, colonists dumped tea into Boston Harbor. Parliament answered with the Intolerable Acts. Fighting began at Lexington and Concord on April 19, 1775. Congress adopted the Declaration of Independence on July 4, 1776.",
    flashcards: [
      { q: "Why did Britain tax the colonies after the French and Indian War?", a: "Britain owed a large war debt. Taxes were meant to raise money." },
      { q: "What did colonists mean by \"taxation without representation\"?", a: "They had no vote in Parliament, yet Parliament taxed them." },
      { q: "What happened at Lexington and Concord?", a: "The first fighting of the war began there on April 19, 1775." },
    ],
    followUps: [
      {
        q: "What events led to the American Revolution, in order?",
        a: "The key events ran from 1763 to 1775. The Proclamation of 1763 limited settlement west of the Appalachian Mountains. Parliament passed the Sugar Act in 1764 and the Stamp Act in 1765. The Townshend Acts followed in 1767, and the Boston Massacre came in 1770. The Boston Tea Party was in 1773, then the Intolerable Acts in 1774. Fighting began at Lexington and Concord in 1775.",
      },
      {
        q: "What were the Intolerable Acts?",
        a: "The Intolerable Acts were laws Parliament passed in 1774 to punish Massachusetts after the Boston Tea Party. One law closed Boston Harbor until the town paid for the destroyed tea. Another cut back self-government in Massachusetts. Colonists in other colonies saw the laws as a threat to their own rights, which helped unite them. The First Continental Congress met in September 1774 in response.",
      },
      {
        q: "What were the economic and political causes of the American Revolution?",
        a: "The economic causes were British taxes and trade rules, and the political causes were a dispute over who had the right to govern the colonies. Britain taxed the colonies to pay war debts, and trade laws limited colonial commerce. Politically, colonists said only their own assemblies could tax them, while Parliament claimed power to make laws for them in all cases. Historians weigh these causes in different ways.",
      },
    ],
    quiz: [
      { q: "Which 1765 law raised money from the colonies and drew heated protest?", options: ["Tea Act", "Stamp Act", "Sugar Act", "Navigation Acts"], answer: 1, why: "Parliament passed the Stamp Act in 1765, and colonists protested it." },
      { q: "What happened in Boston Harbor in December 1773?", options: ["A naval battle", "A treaty signing", "Colonists dumped tea", "A fire"], answer: 2, why: "Colonists dumped chests of tea into the harbor." },
      { q: "What did Parliament pass after the Boston Tea Party?", options: ["The Intolerable Acts", "The Bill of Rights", "The Stamp Act", "The Declaration"], answer: 0, why: "The Intolerable Acts punished Massachusetts for the Tea Party." },
    ],
  },
  {
    slug: "treaty-of-versailles",
    alias: "versailles",
    status: "live",
    title: "Treaty of Versailles",
    subject: "History",
    context:
      "The Treaty of Versailles was signed on June 28, 1919. It ended World War 1 between Germany and the Allies. Article 231 made Germany accept responsibility for the war. Germany had to pay reparations. Germany lost land in Europe and all its colonies. Its army and navy were limited. The treaty also created the League of Nations. Historians debate how harsh it was.",
    flashcards: [
      { q: "When was the Treaty of Versailles signed?", a: "June 28, 1919." },
      { q: "What did Article 231 say?", a: "Germany had to accept responsibility for the war. People call it the war guilt clause." },
      { q: "What did Germany lose in the treaty?", a: "Land in Europe and all its overseas colonies." },
    ],
    followUps: [
      {
        q: "Why did the United States reject the Treaty of Versailles?",
        a: "The US Senate refused to approve the treaty in 1919 and again in 1920, mainly because of the League of Nations. Some senators, led by Henry Cabot Lodge, feared the League's rules could pull the country into wars without a vote by Congress. President Wilson refused to accept changes, and the two sides never reached a compromise. The United States later made a separate peace with Germany in 1921.",
      },
      {
        q: "Why did Germans hate the Treaty of Versailles?",
        a: "Many Germans saw the treaty as unfair and called it a dictated peace, because Germany was not allowed to negotiate it. They resented Article 231, which made Germany accept responsibility for the war. The reparations, the loss of land and colonies, and the limit of 100,000 soldiers on the army also angered them. Later, politicians used this anger to win support. Historians debate how harsh the treaty really was.",
      },
      {
        q: "Did the Treaty of Versailles cause World War 2?",
        a: "It contributed to the causes, but most historians say it did not cause the war alone. German anger over the treaty gave nationalist politicians, including Adolf Hitler, a powerful message. But other events mattered too, such as the Great Depression, the weakness of the League of Nations and decisions by leaders in the 1930s. Historians still debate how large a role the treaty played.",
      },
    ],
    quiz: [
      { q: "Which war did the Treaty of Versailles end?", options: ["World War 2", "The Korean War", "The Civil War", "World War 1"], answer: 3, why: "The treaty ended World War 1 between Germany and the Allies." },
      { q: "What international group did the treaty create?", options: ["The United Nations", "The League of Nations", "NATO", "The European Union"], answer: 1, why: "The treaty included the Covenant of the League of Nations." },
      { q: "Which statement is true?", options: ["Germany paid nothing", "Germany kept all its colonies", "Germany was told to pay reparations", "Germany could keep any army size"], answer: 2, why: "Germany had to pay reparations, and its army and navy were limited." },
    ],
  },
  {
    slug: "renaissance",
    alias: "renaissance",
    status: "live",
    title: "The Renaissance",
    subject: "History",
    context:
      "Renaissance is a French word that means \"rebirth.\" This period is generally said to have begun in Italy in the 14th century. People became interested again in the learning of ancient Greece and Rome. A movement called humanism grew. Wealthy families such as the Medici paid for art. Leonardo da Vinci and Michelangelo were leading artists. Historians debate exactly when it began.",
    flashcards: [
      { q: "What does \"Renaissance\" mean?", a: "Rebirth. It is a French word." },
      { q: "Where did the Renaissance begin?", a: "In Italy, generally dated to the 14th century." },
      { q: "Who were the Medici?", a: "A wealthy family in Florence that paid for art and learning." },
    ],
    followUps: [
      {
        q: "When did the Renaissance start and end?",
        a: "The Renaissance began in Italy in the 14th century and lasted into the 1500s and early 1600s, depending on the country. It spread to the rest of Europe in the 1400s and 1500s. Historians do not agree on exact dates, so textbooks often give a range of years instead of one start and one end.",
      },
      {
        q: "Did people in the Renaissance believe in God?",
        a: "Yes, most people in the Renaissance were Christian, and many humanists were deeply religious. Religion stayed central to daily life. Humanists studied ancient Greek and Roman writers, but most did not reject faith. The Church was also a major patron of art. Michelangelo painted the Sistine Chapel ceiling for the pope, and Leonardo da Vinci painted the religious scene The Last Supper.",
      },
      {
        q: "Why did the Renaissance begin in Italy?",
        a: "Historians point to several things that came together in Italy: rich trading cities, wealthy patrons, and the legacy of ancient Rome. City-states such as Florence and Venice grew rich from trade and banking. Families like the Medici paid artists and scholars. Roman ruins and old Latin texts were all around, and some Greek scholars brought manuscripts to Italy. Historians debate how much each factor mattered.",
      },
    ],
    quiz: [
      { q: "The Renaissance renewed interest in the learning of which cultures?", options: ["Ancient Greece and Rome", "Ancient Egypt only", "Viking lands", "Ancient China only"], answer: 0, why: "People revived the learning of ancient Greece and Rome." },
      { q: "Which movement focused on human achievement and classical learning?", options: ["Feudalism", "Humanism", "Industrialism", "Imperialism"], answer: 1, why: "Humanism grew first in Italy during the Renaissance." },
      { q: "Which two artists belong to the Renaissance?", options: ["Picasso and Warhol", "Monet and Van Gogh", "Leonardo da Vinci and Michelangelo", "Dali and Pollock"], answer: 2, why: "Leonardo da Vinci and Michelangelo were leading artists of the period." },
    ],
  },
  {
    slug: "civil-rights-movement",
    alias: "civilrights",
    status: "live",
    title: "Civil Rights Movement",
    subject: "History",
    context:
      "The civil rights movement of the 1950s and 1960s worked to end racial segregation. On May 17, 1954, the Supreme Court ruled that segregated public schools were unconstitutional. In 1955, Black residents of Montgomery began a bus boycott that lasted 381 days. President Johnson signed the Civil Rights Act on July 2, 1964. He signed the Voting Rights Act on August 6, 1965.",
    flashcards: [
      { q: "What did Brown v. Board of Education decide in 1954?", a: "Segregated public schools were unconstitutional. The vote was unanimous." },
      { q: "How long did the Montgomery bus boycott last?", a: "381 days, beginning in December 1955." },
      { q: "What did the Voting Rights Act of 1965 outlaw?", a: "Discriminatory voting practices. It also suspended literacy tests in places that had used them to block Black voters." },
    ],
    followUps: [
      {
        q: "Who were the Big Six of the civil rights movement?",
        a: "The Big Six were six leaders of major civil rights groups: Martin Luther King Jr., A. Philip Randolph, Roy Wilkins, Whitney Young, James Farmer and John Lewis. King led the Southern Christian Leadership Conference, and Wilkins led the NAACP. Young led the National Urban League, Farmer led CORE, and Lewis led SNCC. Randolph headed a labor union. They helped plan the March on Washington on August 28, 1963.",
      },
      {
        q: "When did the civil rights movement start and end?",
        a: "Historians usually date the movement from the mid-1950s to the late 1960s, often from the 1954 Brown decision or the 1955 Montgomery bus boycott to 1968. The fight for equal rights began earlier, and it did not stop in 1968. Some end the story with the Fair Housing Act of April 11, 1968, or with the assassination of Martin Luther King Jr. on April 4, 1968.",
      },
      {
        q: "What did President Kennedy say about civil rights?",
        a: "On June 11, 1963, President Kennedy gave a televised speech calling civil rights a moral issue and said he would ask Congress for a new law. He spoke after Alabama's governor tried to block two Black students from enrolling at the University of Alabama. Kennedy was assassinated in November 1963, and President Johnson later signed the Civil Rights Act of 1964.",
      },
    ],
    quiz: [
      { q: "On what date did the Supreme Court decide Brown v. Board of Education?", options: ["May 17, 1954", "July 2, 1964", "August 6, 1965", "December 1, 1955"], answer: 0, why: "The Court ruled on May 17, 1954." },
      { q: "How many days did the Montgomery bus boycott last?", options: ["28", "381", "100", "1,000"], answer: 1, why: "The boycott lasted 381 days." },
      { q: "Which law of July 2, 1964 banned discrimination in public places and jobs?", options: ["The Voting Rights Act", "The Stamp Act", "The Civil Rights Act", "The Fifteenth Amendment"], answer: 2, why: "President Johnson signed the Civil Rights Act on July 2, 1964." },
    ],
  },
  {
    slug: "great-depression-causes",
    alias: "depression",
    status: "live",
    title: "Causes of the Great Depression",
    subject: "History",
    context:
      "The Great Depression began in 1929 and lasted about a decade. The 1929 stock market crash was part of the early crisis. Historians say it was not the only cause. The Federal Reserve raised interest rates in 1928 and 1929. Banks failed in waves, and the money supply shrank. The gold standard helped spread the crisis to other countries. Historians and economists still debate how much each cause mattered.",
    flashcards: [
      { q: "When did the Great Depression begin?", a: "In 1929." },
      { q: "What did the Federal Reserve do in 1928 and 1929?", a: "It raised interest rates." },
      { q: "How did the gold standard affect the crisis?", a: "It helped spread the downturn to other countries." },
    ],
    followUps: [
      {
        q: "What are the five main causes of the Great Depression?",
        a: "No single list is official, but five causes often named are the stock market crash, bank failures, falling spending, Federal Reserve policy tied to the gold standard, and high tariffs. The 1929 crash destroyed wealth and confidence. Banks failed and savings vanished. People and firms cut spending. The Smoot-Hawley Tariff of 1930 raised import taxes, and other countries answered with their own, which reduced trade.",
      },
      {
        q: "Did the stock market crash cause the Great Depression?",
        a: "The crash was part of the early crisis, but most historians say it did not cause the Depression by itself. The market fell sharply in October 1929 and wiped out much wealth, and the economy had begun to weaken even before that. The Depression grew much deeper because of waves of bank failures, falling spending and policy choices in the years that followed.",
      },
      {
        q: "How long did the Great Depression last, and how did it end?",
        a: "In the United States, the Great Depression lasted about ten years, from 1929 to around 1939, and the economy reached its lowest point in 1933. That year, about one worker in four had no job. Recovery came slowly, helped by New Deal programs and bank reforms. Large government spending for World War 2 then brought unemployment down by the early 1940s. Economists debate how much each step helped.",
      },
    ],
    quiz: [
      { q: "In which year did the Great Depression begin?", options: ["1914", "1939", "1945", "1929"], answer: 3, why: "The Depression began in 1929." },
      { q: "What happened to many banks in the early 1930s?", options: ["They grew rich", "They failed", "They merged into one", "They opened new branches in every town"], answer: 1, why: "Banking panics in 1930 and 1931 led to many bank failures." },
      { q: "Which statement is true?", options: ["Experts agree on one cause", "The crash alone explains everything", "Historians still debate the causes", "The gold standard had no effect"], answer: 2, why: "Researchers have debated the causes for decades." },
    ],
  },
  {
    slug: "reconstruction-after-the-civil-war",
    alias: "reconstruct",
    status: "live",
    title: "Reconstruction after the Civil War",
    subject: "History",
    context:
      "Reconstruction lasted from 1865 to 1877. The United States tried to rebuild the South and protect the rights of formerly enslaved people. The 13th Amendment ended slavery. The 14th Amendment gave citizenship and equal protection. The 15th Amendment, adopted in 1870, barred denying the vote because of race. Congress created the Freedmen's Bureau. Reconstruction ended in 1877. Historians have judged it in different ways.",
    flashcards: [
      { q: "When was Reconstruction?", a: "From 1865 to 1877, after the Civil War." },
      { q: "What did the 14th Amendment do?", a: "It gave citizenship to people born in the United States and promised equal protection of the laws." },
      { q: "What were the Black Codes?", a: "Southern laws that limited the rights and work choices of freed Black people." },
    ],
    followUps: [
      {
        q: "What were the three major issues of Reconstruction?",
        a: "Historians often group the main issues of Reconstruction into three: how to bring the Southern states back into the Union, how to rebuild the South, and what rights formerly enslaved people would have. Leaders argued over how harsh the terms for former Confederate states should be. The South also needed new railroads, farms and schools after the war. The 13th, 14th and 15th Amendments tried to answer the question about rights.",
      },
      {
        q: "How did Presidential Reconstruction differ from Congressional Reconstruction?",
        a: "Presidential Reconstruction was lenient toward former Confederates, while Congressional Reconstruction added stronger protections for Black citizens. Under President Andrew Johnson in 1865, Southern states needed only to accept the end of slavery to rejoin, and many passed Black Codes. Congress rejected that plan. In 1867 it passed Reconstruction Acts that placed the South under army districts and required states to ratify the 14th Amendment and allow Black men to vote.",
      },
      {
        q: "Were there still slaves during Reconstruction?",
        a: "Slavery ended legally in December 1865, when the 13th Amendment was ratified, so people could no longer be held as slaves. But many freed people still faced forced or unfair labor. Black Codes limited their work choices, and sharecropping tied many families to debt. The 13th Amendment also allows forced labor as punishment for a crime, and some Southern states used that to lease out prisoners.",
      },
    ],
    quiz: [
      { q: "Which amendment ended slavery?", options: ["The 13th", "The 14th", "The 15th", "The 19th"], answer: 0, why: "The 13th Amendment abolished slavery." },
      { q: "Which amendment barred denying the vote because of race?", options: ["The 13th", "The 14th", "The 15th", "The 26th"], answer: 2, why: "The 15th Amendment was adopted in 1870." },
      { q: "What was the Freedmen's Bureau?", options: ["A bank", "A federal aid agency", "A Southern army", "A newspaper"], answer: 1, why: "Congress created it in 1865 to oversee the move from slavery to freedom." },
    ],
  },
]
