DK_STORIES.push({
 "id": "nine-seventeen",
 "title": "Nine Seventeen",
 "author": "DreamKit Demo",
 "sample": true,
 "genre": "Thriller",
 "cover": "assets/nine-seventeen.svg",
 "chapter": "Chapter 9: The Ticket",
 "pageLabel": "PAGE 1 OF 1",
 "blurb": "Everyone agrees Edwin Holloway was on the last train out that night. A stopped clock and an old typewriter disagree.",
 "paragraphs": [
  "The house had been closed up since the funeral. Dust sheets over the chairs, the curtains drawn, the air flat and cold.",
  {
   "html": "<p>Only one thing was wrong. In the front hall, the grandfather clock had stopped at <span class=\"clue\" id=\"clueA\">nine seventeen</span>, its pendulum hanging dead still, as if someone had reached in and held it.</p>"
  },
  "Nell went through the study drawer by drawer. Receipts, letters from the bank, a pocket diary with nothing written in it after March.",
  "At the back of the last drawer, tucked inside an envelope from the railway, was a single ticket for the 9:40 to the coast. The train Edwin had supposedly taken.",
  {
   "html": "<p>I turned it over. The punch mark was beside the departure time, but not the departure he had told everyone. It was beside <span class=\"clue\" id=\"clueB\">nine seventeen</span>. Not the 9:40 at all.</p>"
  },
  "He had never boarded the late train. He had been here, in this hall, at the exact minute the clock stopped.",
  "Nell sat down hard in the desk chair. Across the room, under its dust cover, Edwin's old typewriter sat where it always had.",
  "She heard the carriage shift before she saw the cover move. Before her fingers touched it, the first key rose and struck.",
  {
   "html": "<div class=\"typed\" id=\"reveal\" aria-live=\"polite\"></div>"
  },
  "The keys fell still. In the hall, very slowly, the grandfather clock began to tick again."
 ],
 "effects": [
  {
   "effect": "clue",
   "after": "Not the 9:40 at all.",
   "linkFrom": "clueA",
   "linkTo": "clueB",
   "text": "he stopped it himself"
  },
  {
   "effect": "typewriter",
   "after": "the first key rose and struck.",
   "target": "reveal",
   "text": "YOU TOLD THEM HE TOOK THE LATE TRAIN.\\nI WAS IN THE HALL THAT NIGHT.\\nI SAW ~YOUR HAND~ EVERYTHING.\\nI STOPPED THE CLOCK."
  }
 ]
});
