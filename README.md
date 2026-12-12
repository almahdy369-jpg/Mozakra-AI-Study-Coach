# Mozakra مذاكرة · AI study coach

The teacher drops a lecture PDF into Google Drive. Gemini writes a summary, key terms and questions, and code throws out the weak ones. Every morning each student gets a 5-minute quiz on the questions they are due to see, and every answer decides when that question comes back.

Built with n8n, Gemini, Google Drive, Docs, Sheets and Gmail. No chat bot, no Meta.

**Try it:** open `index.html`, or the GitHub Pages site of this repository. The page runs the Code nodes from the workflow files. Google, Gmail and Gemini are simulated, and all people are made up.

## Workflows

| File | Starts when | What it does |
| --- | --- | --- |
| `mozakra-1-teacher-side.json` | A PDF lands in the Lectures folder | Reads the text, asks Gemini for a study pack, checks every question, writes the Google Doc, fills the question bank, makes a card per student and question, emails the teacher |
| `mozakra-2-student-side.json` | Every day at 7:00, or a student opens a quiz link | Plans and emails each quiz, shows the quiz page, grades it, moves the cards, shows the score with explanations |
| `mozakra-3-weekly-report-errors.json` | Friday at 16:00, or any Mozakra workflow fails | Emails the teacher scores, weakest topics and hardest questions. Logs each failure in the sheet and emails it |

## The rules

- **Question check:** four different options, one answer from A to D, no repeats, no "all of the above". A lecture needs at least 8 good questions.
- **Quiz order:** last wrong answers first, then lower boxes, then the oldest.
- **Boxes:** box 1 comes back the next day, box 2 after 3 days, box 3 after 7, box 4 after 14. Right moves up one box. Wrong goes back to box 1.
- **Quiz links:** each has a secret code and works once. With two open tabs, only the first answers count.

## Set it up

1. Upload `google-sheet/Mozakra.xlsx` to Google Drive and open it as a Google Sheet. Fill in `teacher_email` in Settings and add your students. A student needs `active` set to `TRUE`.
2. Make two Drive folders, one for lectures and one for study packs.
3. Import the three workflow files into n8n. Connect Google Drive, Docs, Sheets, Gmail and Gemini credentials.
4. Replace the placeholders:
   - `YOUR_GOOGLE_SHEET_ID` in every Google Sheets node
   - `YOUR_LECTURES_FOLDER_ID` in **Upload Lecture**
   - `YOUR_STUDY_PACKS_FOLDER_ID` in **Create Study Pack Doc**
   - In the settings of all three workflows, pick workflow 3 as the error workflow
5. Copy the production URL of **Open Quiz Link** into `quiz_form_url` in the Settings tab. Students need to reach it, so n8n needs a public https address. Free ngrok addresses do not work here: their warning page blocks the request that loads the questions, and the quiz keeps loading.
6. Activate workflow 3, then 1 and 2.

The quiz time is set in the **Every Morning 7:00** node. All times are Cairo time.

## Tests

```
node --test tests/workflows.test.mjs
```

After changing a workflow file, run `node tools/build-data.mjs` so the page uses the new version.

## Privacy

The files contain no credentials, email addresses, sheet IDs or student data. Before you publish your own export, check it for all four.

## Credits

A project from the OMNA n8n Automation Track. The page design follows [OMNA Mozakra](https://omnyaatef22.github.io/OMNA-Mozakra/) by OMNA Automation Studio.
