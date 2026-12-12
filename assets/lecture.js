// The demo lecture: what Gemini would return for a short PDF. Written by hand for this page, with two weak questions left in on purpose.
globalThis.MOZAKRA_LECTURE = {
  lecture_title: 'Webhooks and JSON in n8n',
  summary: 'A webhook is a URL that starts a workflow when another app calls it. The call carries data as JSON: named fields inside curly braces, lists inside square brackets. In n8n every step receives a list of items, works on each one and passes a new list on. Expressions read fields from those items, and an IF node sends each item down one of two paths.',
  key_terms: [
    { term: 'Webhook', definition: 'A URL that starts a workflow when it is called.' },
    { term: 'Payload', definition: 'The data that arrives with the call.' },
    { term: 'JSON object', definition: 'Named fields inside curly braces.' },
    { term: 'Item', definition: 'One record moving through a workflow.' },
    { term: 'Expression', definition: 'A small formula that reads data from earlier steps.' },
    { term: 'Status code', definition: 'The number that says how a web request went.' },
  ],
  questions: [
    ['Webhook', 'What starts a workflow that begins with a Webhook node?', 'A fixed time of day', 'A call to its URL', 'A new row in a sheet', 'Opening the editor', 'B', 'The Webhook node waits for another app to call its URL.'],
    ['JSON', 'Which characters wrap a JSON object?', 'Square brackets [ ]', 'Round brackets ( )', 'Curly braces { }', 'Angle brackets < >', 'C', 'Curly braces hold an object. Square brackets hold a list.'],
    ['Items', 'A node receives 12 items and runs once for each. How many times does it run?', '12 times', 'Once', 'Twice', 'It depends on the hour', 'A', 'Most n8n nodes run once per incoming item.'],
    ['Expressions', 'What does {{ $json.email }} read?', 'The address of the n8n owner', 'Every email in the sheet', 'The last email that was sent', 'The email field of the current item', 'D', '$json is the current item, so $json.email is its email field.'],
    ['HTTP methods', 'Which method normally sends new data to an API?', 'GET', 'POST', 'HEAD', 'OPTIONS', 'B', 'GET reads data. POST sends it in the body of the request.'],
    ['Status codes', 'What does status code 404 mean?', 'The request worked', 'You are not signed in', 'The address was not found', 'The server is too busy', 'C', '404 means nothing exists at that address.'],
    ['Weak', 'Which of these can start a workflow?', 'A schedule', 'A webhook', 'A form', 'All of the above', 'D', 'Each one is a trigger.'],
    ['IF node', 'What does an IF node do with each item?', 'Sends it down one of two paths', 'Deletes it', 'Sorts it by date', 'Turns it into a file', 'A', 'The condition is checked per item: true goes one way, false the other.'],
    ['JSON', 'In {"tags": ["a", "b"]}, what is tags?', 'A number', 'A list', 'An object', 'A true or false value', 'B', 'Square brackets make a list, here with two texts.'],
    ['Weak', 'Where does the payload of a webhook call arrive?', 'In the output', 'In the output', 'In the logs', 'In the settings', 'A', 'The node outputs the payload.'],
    ['Credentials', 'Where should an API key be kept in n8n?', 'In a sticky note', 'In the workflow name', 'In the URL', 'In a credential', 'D', 'Credentials are encrypted and stay out of exported files.'],
    ['Testing', 'Why pin data on a trigger while building?', 'To reuse the same test data on every run', 'To make the workflow public', 'To delete old runs', 'To skip the next node', 'A', 'Pinned data lets you run later steps without calling the trigger again.'],
    ['Errors', 'What does an error workflow do?', 'Stops n8n', 'Deletes the failed run', 'Runs when another workflow fails', 'Fixes the code', 'C', 'It starts with the details of the failure, so it can log it and alert someone.'],
    ['Webhook', 'Which webhook URL works while the workflow is active?', 'The test URL', 'The production URL', 'The editor URL', 'The docs URL', 'B', 'The test URL only listens while you are testing in the editor.'],
  ].map(([topic, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation]) => ({ topic, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation })),
};
