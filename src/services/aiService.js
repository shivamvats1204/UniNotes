// This is a mock AI service. In production, this would call an LLM API.

const classifyNote = async (text) => {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Simple heuristic or random for mock purposes
    // In a real scenario, 'text' would be sent to the LLM

    // Mock Data Generator
    const subjects = ['PSCP', 'Maths', 'Physics', 'Chemistry', 'English'];
    const years = ['1st-year', '2nd-year', '3rd-year', '4th-year'];

    const randomSubject = subjects[Math.floor(Math.random() * subjects.length)];
    const randomYear = years[Math.floor(Math.random() * years.length)];
    const randomChapter = `chapter-${Math.floor(Math.random() * 5) + 1}`;

    // Determine path based on classification
    // Structure: uploads/year/subject/chapter/
    const destinationPath = `${randomYear}/${randomSubject}/${randomChapter}/`;

    return {
        title: `${randomSubject} Notes - ${randomChapter}`,
        abstract: `These are detailed notes for ${randomSubject}, covering key concepts in ${randomChapter}. Auto-generated summary based on content analysis.`,
        year: randomYear,
        subject: randomSubject,
        chapter: randomChapter,
        path: destinationPath,
        quality_score: Math.floor(Math.random() * 2) + 3, // Random score 3-5
        spam_score: 0.1, // Low spam probability
        is_safe: true
    };
};

module.exports = {
    classifyNote
};
