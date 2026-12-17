import type { StudyPage } from "./pages"

export const videoDPages: StudyPage[] = [
  {
    slug: "relative-and-absolute-dating-of-rocks",
    video: { id: "mIIJd66Ycr8", title: "How old is the Earth?: Crash Course Geology #17", channel: "CrashCourse" },
    status: "live",
    title: "Relative and absolute dating of rocks",
    subject: "Earth science",
    context:
      "Geologists date rocks in two ways. Relative dating puts events in order from oldest to youngest. It does not give an age in years. In undisturbed layers, the oldest layer lies at the bottom. Absolute dating gives an age in years. Many methods use radioactive decay. A half-life is the time for half of the atoms in a sample to decay.",
    flashcards: [
      { q: "What does relative dating tell you?", a: "The order of events or rock layers, from oldest to youngest. It gives no age in years." },
      { q: "What is the law of superposition?", a: "In undisturbed rock layers, the oldest layer is at the bottom and the youngest is at the top." },
      { q: "What is a half-life?", a: "The time it takes for half of the atoms in a sample to decay." },
    ],
    followUps: [
      {
        q: "How do you find the relative age of rocks?",
        a: "Use the order of the layers and the clues that cut across them. Under the law of superposition, lower layers are older. A fault or an igneous intrusion that cuts through layers is younger than the layers it cuts. Pieces of one rock found inside another, called inclusions, are older than the rock that holds them.",
      },
      {
        q: "Which kinds of rock can be dated with radioactive decay?",
        a: "Igneous rocks work best. When magma cools, crystals trap radioactive atoms, and the decay clock starts. Most sedimentary rocks cannot be dated this way, because their grains come from older rocks. Geologists often date a lava flow or an ash layer above and below a sedimentary layer. Those two ages bracket the age of the layer between them.",
      },
      {
        q: "Why is carbon-14 not used to date old rocks?",
        a: "Carbon-14 has a half-life of about 5,730 years, so it works only for remains younger than about 50,000 years. After that, too little is left to measure. For old rocks, geologists use isotopes with very long half-lives. Uranium-238, for example, decays to lead-206 and has a half-life of about 4.5 billion years.",
      },
    ],
    quiz: [
      { q: "In undisturbed rock layers, where is the oldest layer?", options: ["At the top", "In the middle", "At the bottom", "It changes each year"], answer: 2, why: "The law of superposition says each layer is younger than the one below it." },
      { q: "Which kind of dating gives an age in years?", options: ["Absolute dating", "Relative dating", "Both give only an order", "Neither can give a number"], answer: 0, why: "Many absolute dating methods use radioactive decay to find an age in years. Relative dating gives only an order." },
      { q: "After one half-life, how much of the original parent atoms is left?", options: ["All of it", "One quarter", "None of it", "Half"], answer: 3, why: "A half-life is the time for half of the atoms to decay, so half remain." },
    ],
  },
  {
    slug: "how-fossils-form",
    video: { id: "iWUp2kMCv6o", title: "How Do Fossils Form?: Crash Course Geology #18", channel: "CrashCourse" },
    status: "live",
    title: "How fossils form",
    subject: "Earth science",
    context:
      "Fossils usually form when an organism is buried quickly in sediment. Quick burial protects the remains from decay. Soft parts usually decay, so hard parts such as bones, teeth and shells fossilize most often. In one common process, mineral-rich water fills empty spaces in the hard parts. Trace fossils, such as footprints and burrows, record the activity of an organism.",
    flashcards: [
      { q: "Why does quick burial help fossils form?", a: "Quick burial in sediment protects the remains from decay." },
      { q: "What is the difference between a mold and a cast?", a: "A mold is the hollow left when a shell or bone dissolves. A cast forms when minerals or sediment fill the hollow." },
      { q: "What is a trace fossil?", a: "Evidence of an organism's activity, such as a track or a burrow, instead of its body." },
    ],
    followUps: [
      {
        q: "Are fossils still forming today?",
        a: "Yes. Fossils still form wherever organisms are buried quickly in sediment, such as on lake bottoms, in river deltas and on the sea floor. Most organisms never become fossils, because they are eaten or decay first. Turning remains into a mineral fossil usually takes thousands of years or more.",
      },
      {
        q: "Is every fossil a dinosaur?",
        a: "No. A fossil is any preserved sign of ancient life. Fossils include plants, shells, insects, fish and tiny microbes, as well as dinosaurs. Dinosaurs are only one group of animals that left fossils. Most fossils are of animals that lived in water, because sediment buries them quickly.",
      },
      {
        q: "What are the main ways fossils are preserved?",
        a: "Common ways include permineralization, molds and casts, and preservation of the original material. In permineralization, mineral-rich water fills the empty spaces in bone or wood. Molds and casts form when the original part dissolves and the hollow fills. In rare cases, an organism stays almost whole in amber, ice or tar.",
      },
    ],
    quiz: [
      { q: "Which body part is most likely to become a fossil?", options: ["Skin", "A tooth", "Muscle", "A fresh leaf"], answer: 1, why: "Hard parts such as teeth, bones and shells survive far better than soft tissue." },
      { q: "What is a cast?", options: ["A footprint in mud", "A hollow where a shell dissolved", "A fossil made when minerals or sediment fill a mold", "A piece of living bone"], answer: 2, why: "A cast forms inside a mold when it fills with minerals or sediment." },
      { q: "Which of these is a trace fossil?", options: ["A preserved shell", "A fossil tooth", "A fossil bone", "A fossil footprint"], answer: 3, why: "A footprint records what an animal did. It is not part of the body." },
    ],
  },
  {
    slug: "how-magnets-and-magnetic-fields-work",
    video: { id: "jG7ULeWUfDw", title: "Do we actually know how magnets work? - Rachel Yang", channel: "TED-Ed" },
    status: "live",
    title: "How magnets and magnetic fields work",
    subject: "Physics",
    context:
      "Iron can become a magnet. Inside iron are small regions called domains. Each domain acts like a tiny magnet. In unmagnetized iron, the domains point in random directions. In a magnet, many domains line up. Every magnet has a north pole and a south pole. Outside a magnet, field lines run from the north pole to the south pole. Like poles repel, and unlike poles attract.",
    flashcards: [
      { q: "What is a magnetic domain?", a: "A small region in a magnetic material that acts like a tiny bar magnet." },
      { q: "How are domains arranged in a magnet and in unmagnetized iron?", a: "In unmagnetized iron, domains point in random directions. In a magnet, many domains line up." },
      { q: "What happens if you cut a magnet in half?", a: "Each piece has both a north pole and a south pole. No one has ever found a single pole on its own." },
    ],
    followUps: [
      {
        q: "Can a magnet lose its magnetism?",
        a: "Yes. Heating, hitting or dropping a magnet can knock its domains out of line, and the magnet weakens. Heat above a temperature called the Curie temperature removes the magnetism completely. A strong opposing magnetic field can also weaken it. If you leave a good magnet alone, it loses very little over many years.",
      },
      {
        q: "Why do magnets attract iron but not wood or plastic?",
        a: "Iron, nickel and cobalt have domains that can line up, so a magnet pulls on them. In wood and plastic, the atoms respond so weakly that a magnet does almost nothing to them. Some metals, such as copper and aluminum, are also barely affected by an ordinary magnet.",
      },
      {
        q: "How are magnetic fields made?",
        a: "Moving electric charges make magnetic fields. In a permanent magnet, the spin of the electrons in iron atoms makes each atom act like a tiny magnet, and the aligned domains add their fields together. An electric current in a wire also makes a magnetic field, which is how an electromagnet works. Coiling the wire makes the field stronger.",
      },
    ],
    quiz: [
      { q: "What do like magnetic poles do?", options: ["Attract", "Repel", "Cancel out", "Join together"], answer: 1, why: "Like poles repel. Unlike poles attract." },
      { q: "Outside a magnet, field lines are drawn from where to where?", options: ["South pole to north pole", "Both poles to the middle", "The middle to both poles", "North pole to south pole"], answer: 3, why: "Outside a magnet, field lines run from a north pole to a south pole." },
      { q: "What are the domains in an unmagnetized piece of iron like?", options: ["Lined up in one direction", "Random in direction", "All gone", "Frozen in place"], answer: 1, why: "Domains point in random directions, so their effects largely cancel." },
    ],
  },
  {
    slug: "alexander-the-great-and-his-empire",
    video: { id: "bVjKL1zd-vQ", title: "Was Alexander the Great really that great? - Stephanie Honchell Smith", channel: "TED-Ed" },
    status: "live",
    title: "Alexander the Great and his empire",
    subject: "History",
    context:
      "Alexander the Great was king of Macedon. In 334 BCE he crossed into Asia and attacked the Persian Empire. He defeated the Persian king Darius III and took Babylon. He died in Babylon in 323 BCE. His generals then fought over the empire, and it split into separate kingdoms. Historians judge him in different ways. Some stress his skill as a general. Others stress his violence, including massacres.",
    flashcards: [
      { q: "What empire did Alexander attack in 334 BCE?", a: "The Persian Empire. He crossed from Europe into Asia that year." },
      { q: "When and where did Alexander die?", a: "In Babylon, in 323 BCE, after he fell ill." },
      { q: "What happened to his empire after he died?", a: "His generals, the Diadochi, fought for power. The empire split into separate kingdoms." },
    ],
    followUps: [
      {
        q: "Where was Alexander the Great born, and who taught him?",
        a: "Alexander was born in Pella, the capital of Macedon, in 356 BCE. His father was King Philip II, who built a strong army. The Greek philosopher Aristotle taught Alexander as a boy. Alexander became king at about age 20, in 336 BCE, after Philip was killed.",
      },
      {
        q: "How far did Alexander's empire reach?",
        a: "It stretched from Greece and Egypt in the west to the Indus River valley in the east. Alexander conquered the Persian Empire, including Egypt, Mesopotamia and Persia. In India, his soldiers refused to march any farther east, and he turned back.",
      },
      {
        q: "What was the Hellenistic era?",
        a: "The Hellenistic era is the period after Alexander's death when Greek culture spread across the lands he had conquered. It is often dated from 323 BCE until Rome took over Egypt in 30 BCE. Kingdoms ruled by his successors, such as the Ptolemies in Egypt and the Seleucids in Asia, used Greek language and ideas. Cities such as Alexandria became centers of learning.",
      },
    ],
    quiz: [
      { q: "In 334 BCE, Alexander crossed into Asia to attack which empire?", options: ["The Roman Empire", "The Persian Empire", "The Han Empire", "The Carthaginian Empire"], answer: 1, why: "Alexander began his conquest of the Persian Empire in 334 BCE." },
      { q: "Where did Alexander die in 323 BCE?", options: ["Athens", "Rome", "Carthage", "Babylon"], answer: 3, why: "He died in Babylon in 323 BCE." },
      { q: "Who fought over Alexander's empire after his death?", options: ["His generals, the Diadochi", "The Roman Senate", "The Egyptian priests", "The Spartan kings"], answer: 0, why: "His generals, called the Diadochi, fought for power and the empire split into kingdoms." },
    ],
  },
]
