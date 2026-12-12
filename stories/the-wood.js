DK_STORIES.push({
 "id": "the-wood",
 "title": "The Wood",
 "author": "DreamKit Demo",
 "sample": true,
 "genre": "Any genre",
 "cover": "assets/the-wood.svg",
 "chapter": "Chapter 6: The Fork",
 "pageLabel": "PAGE 1 OF 1",
 "blurb": "Something has been following Wren since the edge of the wood. You decide where she runs.",
 "paragraphs": [
  "The path through the wood had been easy to follow in daylight. In the dark it kept disappearing, swallowed by roots and fallen leaves, and Wren kept losing it and finding it again.",
  "She had heard the footsteps first at the old stone bridge. Soft, careful, always the same distance behind her. When she stopped, they stopped.",
  "Ahead the path split in two. To the left, far off between the trees, there were lanterns, and the faint sound of people singing. To the right, the dark, and the sound of running water.",
  "Behind her, the footsteps were getting closer. She had to choose.",
  {
   "html": "<div id=\"after\"></div>"
  },
  {
   "html": "<template id=\"pathA\" data-title=\"Toward the lanterns\" data-teaser=\"Warm light, singing, people. Safety, maybe.\" data-color=\"#b07a2a\"><p>Wren ran for the light. The lanterns grew bigger and brighter, and the singing grew louder, and then she was stumbling into a clearing full of people around a long table.</p><p>They all stopped singing at once and turned to look at her. Every one of them was smiling. Every one of them had a place set in front of them, and there was one empty chair.</p><p>\"There you are,\" said the woman at the head of the table. \"We've been waiting for you.\"</p></template>"
  },
  {
   "html": "<template id=\"pathB\" data-title=\"Toward the river\" data-teaser=\"Dark and cold. But water hides your trail.\" data-color=\"#2f6fb0\"><p>Wren went right, into the dark, toward the sound of the water. The ground dropped away and she slid the last few feet down a muddy bank into the shallows, gasping at the cold.</p><p>She waded out until the current pulled at her knees and let it carry her trail away. Up on the bank, the footsteps came to the edge, and stopped.</p><p>For a long time, nothing moved. Then, very softly, something up there began to hum the same song she had heard from the lanterns.</p></template>"
  }
 ],
 "effects": [
  {
   "effect": "choice",
   "after": "She had to choose.",
   "a": "pathA",
   "b": "pathB",
   "text": "Which way does Wren go?"
  }
 ]
});
