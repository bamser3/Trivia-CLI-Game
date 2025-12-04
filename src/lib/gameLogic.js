import chalk from "chalk";
import { select } from "@inquirer/prompts";
import { quizzes } from "./quizzes.js";
import gameState from "./state.js";

export async function showMainMenu(gameState) {
    const action = await select ({
        message: "Main Menu",
        choices: [
            { name: "Select a Quiz", value: "selectQuiz"},
            { name: "See History", value: "history"},
            { name: "Reset History", value: "reset"},
            { name: "Quit", value: "quit"},
        ],
    });

    switch (action) {
        case "selectQuiz":
            await quizSelection(gameState);
            break;
        case "history":
            showHistory(gameState);
            await select ({ message: "\nPress enter to go back", choices: [{ name: "Back", value: "back"}]})
            await showMainMenu(gameState)
            break;
        case "reset":
            resetHistory(gameState);
            console.log(chalk.blue("\nStats have been reset."))
            break;
        case "quit":
            console.log("\nThanks for playing!")
            process.exit(0)
    }
}

export async function quizSelection(gameState) {
    //1. Let the user select one of the quizzes
    const selection = await select ({
        message: "Pick a quiz",
        choices: quizzes.map((quiz) => ({
            name: quiz.name,
            value: quiz,
        }))
    });

    //2. Store the current quiz in the gameState 

    gameState.currentQuiz = selection;

    //3. start the quiz

    await startQuiz(gameState)
}

export async function startQuiz(gameState) {
    const quiz = gameState.currentQuiz

    //1. Loop through each question in quiz.questions

    for (let i = 0; i < quiz.questions.length; i++) {
    const question = quiz.questions[i];
    let timeLeft = question.time / 1000 // time in seconds to display 

    console.log(chalk.blue(`Question ${i + 1}: ${question.prompt}`));

    const intervalId = setInterval(() => {
        process.stdout.write(`\rTime left: ${timeLeft} `)
        timeLeft -= 1;
    }, 1000);

    // Race user input vs timeout
    const userAnswer = await Promise.race([
        select({
            message: "Choose your answer",
            choices: question.choices.map(c => ({ name: c, value: c })),
        }),
        new Promise(resolve => setTimeout(() => resolve(null), question.time))
    ]);

    clearInterval(intervalId) // stop the countdown

    console.log() // to move to the next line

    const wasCorrect = userAnswer === question.answer;

    if (userAnswer === null) {
        console.log(chalk.red("\nTime's up! Moving to next question."));
    } else if (wasCorrect) {
        console.log(chalk.green("Correct"));
    } else {
        console.log(chalk.red("Incorrect"));
    }

    gameState.history.push({
        quizName: quiz.name,
        question: question.prompt,
        userAnswer,
        correctAnswer: question.answer,
        wasCorrect,
    });
}

    console.log(chalk.green("Quiz finished!"))

    await showMainMenu(gameState)
        
}

export function showHistory(gameState) {

    const history = gameState.history;

    // Check if history even exists

    if (!history || history.length === 0) {
        console.log(chalk.yellow("No history available yet."));
        return;
    }

     // print all past questions, answer, and correctness

    console.log(chalk.magenta("=== Quiz History ==="))

    history.forEach((entry, index) => {
        console.log(chalk.cyan(`Q${index + 1}: ${entry.question}\n`));
        console.log(`Your answer: ${chalk.yellow(entry.userAnswer)}\n`);
        console.log(`Correct answer: ${chalk.green(entry.correctAnswer)}\n`)

        if (entry.wasCorrect) {
            console.log(chalk.green("Correct\n"));
        }
        else {
            console.log(chalk.red("Incorrect\n"));
        }   
    });

    
   
};

export async function resetHistory(gameState) {

    gameState.history = []

    await showMainMenu(gameState)

}