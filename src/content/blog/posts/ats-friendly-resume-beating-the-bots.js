export default {
  slug: "ats-friendly-resume-beating-the-bots",
  title: "How Applicant Tracking Systems Read Your Resume",
  description:
    "A plain explanation of what applicant tracking systems do with your resume, what trips up parsing, and how to format a file that reads cleanly.",
  category: "ats-and-formatting",
  tags: ["ats", "resume formatting", "parsing"],
  publishedAt: "2026-10-06",
  updatedAt: "2026-10-06",
  readMinutes: 7,
  body: `An applicant tracking system, or ATS, is software employers use to collect and organise job applications. A lot of advice about "beating" these systems is exaggerated. Understanding what the software actually does makes it much easier to format a resume that works for both the system and the person using it.

## What an ATS is

At its core, an ATS is a database with a workflow on top. When you apply online, your details and documents are stored against the vacancy. Recruiters use the system to view applicants, move them between stages, send messages, schedule interviews and keep records. There are many different products on the market, and they do not all behave the same way, which is why sweeping claims about "what the ATS does" are unreliable.

## What happens to your resume

Although products differ, the typical steps look like this:

1. **Upload.** You submit a file, usually PDF or Word, sometimes alongside a form.
1. **Parsing.** The system extracts the text and tries to sort it into fields: name, contact details, employers, job titles, dates, education, skills. This is often what pre-fills the application form you then have to correct.
1. **Storage.** The parsed data and your original file are saved.
1. **Search and filtering.** Recruiters can search applicants by keyword, filter by answers to screening questions, and in some systems see a ranking or match score against the job description.
1. **Human review.** A person opens applications and decides who moves forward. In many systems they can view your original document as well as the parsed version.

## Does the software reject resumes automatically?

This is the most common worry, and the honest answer is that it varies by employer and system. Some points are well established:

- **Screening questions can filter automatically.** If an application asks "Do you have the right to work in this country?" or "Do you hold a current licence?" and your answer does not meet a set requirement, some employers configure the system to decline the application.
- **Ranking and matching features exist** in many products. How much weight recruiters give them differs widely. Some rely on them when volumes are high. Others ignore them and read applications in order.
- **Much filtering is done by people using search.** A recruiter with hundreds of applicants may search for a key term and look first at the resumes that contain it.

So the practical risks are less about a robot throwing your resume away, and more about two things: your information being parsed badly, and your resume not containing the words a recruiter searches for. Both are within your control.

## What can go wrong in parsing

Parsers read the underlying text of a file in sequence. They do not see the page as you do. Problems tend to arise with:

**Text inside images.** If your name or headings are part of a graphic, the parser may see nothing. A resume saved as a scanned image has no readable text at all unless the system applies character recognition, which is not reliable.

**Complex layouts.** Multi-column designs built with tables or text boxes can be read in the wrong order, so that a line from the sidebar lands in the middle of a job description. Modern parsers handle clean columns better than older ones did, but results are not uniform. See [one-column vs two-column resumes](/blog/one-column-vs-two-column-resume) for how to weigh this.

**Headers and footers.** Some parsers skip content in a document's header or footer area. Contact details placed only there may be missed.

**Unusual section headings.** "Where I've Been" instead of "Experience" may not be recognised as a section label.

**Graphics standing in for information.** Skill bars, star ratings, icons and charts carry no text meaning.

**Unusual characters and fonts.** Decorative bullets or fonts that map characters oddly can turn into stray symbols.

**Inconsistent or missing dates.** Parsers look for dates near job titles to build your work history. Missing or oddly formatted dates can lead to roles being merged or misordered.

## How to format a resume that parses cleanly

- Use real, selectable text for everything
- Put your name and contact details in the main body at the top of page one
- Use standard headings: Summary, Experience or Work Experience, Education, Skills, Certifications, Projects
- For each job, keep title, employer and dates together, in the same pattern every time
- Write dates in a common format with month and year, or year only
- Use simple round or square bullets
- Choose a widely available font
- Avoid placing essential information in text boxes, images, headers or footers
- If you use two columns, make sure the reading order is logical when the text is extracted
- Spell out important terms and give the abbreviation too, for example "Search Engine Optimisation (SEO)"
- Submit the file type the employer asks for. If there is no instruction, a text-based PDF or a Word document is normally accepted. More detail is in [PDF or Word: which file format to send](/blog/pdf-or-word-resume-file-format)

If you build your resume in a tool such as [MakeMyForte](/), which offers 24 layouts and exports to PDF or Word, run the test below on the exported file, as you would with any other.

## Keywords without stuffing

Because recruiters search and some systems score for relevance, the words on your resume matter. The approach that works is straightforward:

1. Read the job advert and note the skills, tools, qualifications and job titles it uses.
1. Where you truly have that skill or experience, use the same term the advert uses.
1. Put the most important terms in context, inside your experience bullets, as well as in your skills section.
1. Do not add terms that do not apply to you.

Do not hide keywords in white text. Extracted text shows everything. A step-by-step method is in [how to find and use keywords from a job description](/blog/resume-keywords-from-job-description).

## Test your own resume

You can get a reasonable idea of how a parser will see your file with a simple check:

1. Open your exported PDF or Word file.
1. Select all the text and copy it.
1. Paste it into a plain text editor.
1. Read the result top to bottom.

Look for:

- Your name and contact details present at the top
- Sections in a sensible order
- Each job's title, employer and dates near each other
- No missing chunks, stray symbols or scrambled lines
- Skills appearing as words

If the pasted text reads logically, most parsers should cope. If it is jumbled, simplify the layout and test again. When an online application form pre-fills from your resume, review every field. That form shows you exactly what the system understood, and it is your chance to correct it.

## Remember the human reader

Passing through software is only the first step. A person still decides who gets interviewed, and they tend to scan quickly. A resume stripped of all design to please a parser, but tiring to read, has solved the wrong problem. Aim for a document that is clean and well organised, with clear headings, white space and specific content. That serves both audiences.

## Common myths, briefly

- **"You must use a plain Word document."** Many systems parse text-based PDFs well. Follow the employer's instructions where given.
- **"Any colour or design gets you rejected."** Colour and typography do not affect text extraction. Layout structure does.
- **"You need to match a set percentage of keywords."** There is no universal threshold. Systems and recruiters differ.
- **"The ATS decides who gets hired."** People make hiring decisions. The software organises the queue.

## Checklist

1. Text is selectable, not an image
1. Contact details are in the body of page one
1. Section headings are standard
1. Job titles, employers and dates follow one consistent pattern
1. Key terms from the advert appear where they are true of you
1. No skill bars, charts or text inside graphics
1. The copy-and-paste test produces readable, ordered text
1. The pre-filled application form has been checked and corrected

Get these right and your information will reach the recruiter in a form they can search and read.`,
};
