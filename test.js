const { ComputeBudgetProgram, Connection, Keypair, PublicKey, SystemProgram, Transaction, TransactionInstruction, TransactionMessage, VersionedTransaction} = require('@solana/web3.js');
const { createInitializeMintInstruction, getMintLen, TOKEN_PROGRAM_ID, getAccountLen, createInitializeAccountInstruction, createMintToInstruction, createTransferInstruction } = require('@solana/spl-token');
const { setBalance, compareBalance } = require("./helpers/compareBalance");
const fs = require('fs');
const os = require('os');
const path = require('path');

async function signAndSend(connection, ixs, signers) {
    const { blockhash } =
        await connection.getLatestBlockhash({
        commitment: "finalized"
    });

    const message = new TransactionMessage({
        payerKey: signers[0].publicKey,
        recentBlockhash: blockhash,
        instructions: ixs,
    }).compileToV0Message()

    const tx = new VersionedTransaction(message);
    tx.sign(signers);

    // const simulation = await connection.simulateTransaction(tx, {
    //     commitment: "confirmed",
    //     sigVerify: true,
    //     });
    
    // console.log (simulation);

    const signature = await connection.sendTransaction(tx);

    await connection.confirmTransaction({
        signature,
        blockhash,
    }, "confirmed");

} 

async function main() {
    const connection = new Connection("https://api.devnet.solana.com", "confirmed");
    const programId = new PublicKey("HXQmTh1ukVNuedALMESZ454QHFkCXEB2SwdmNvN6p9kV");

    const keypairPath = path.join(os.homedir(), '.config', 'solana', 'id.json');
    const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf8'));
    const payer = Keypair.fromSecretKey(new Uint8Array(keypairData));

    const mint = Keypair.generate();
    let ixs = [];

    const createIx = SystemProgram.createAccount({
            fromPubkey: payer.publicKey,
            newAccountPubkey: mint.publicKey,
            space: getMintLen([]),
            lamports: await connection.getMinimumBalanceForRentExemption(getMintLen([])),
            programId: TOKEN_PROGRAM_ID,
        });

    const initializeMintIx = createInitializeMintInstruction(
            mint.publicKey,
            9,
            payer.publicKey,
            payer.publicKey
        );

    ixs.push(createIx);
    ixs.push(initializeMintIx);

    await signAndSend(connection, ixs, [payer, mint]);

    ixs = [];

    const tokenAccount1 = Keypair.generate();
    const tokenAccount2 = Keypair.generate();

    const createTokenAccount1Ix = SystemProgram.createAccount({
        fromPubkey: payer.publicKey,
        newAccountPubkey: tokenAccount1.publicKey,
        space: getAccountLen([]),
        lamports: await connection.getMinimumBalanceForRentExemption(getAccountLen([])),
        programId: TOKEN_PROGRAM_ID,
    });

    const initializeTokenAccount1Ix = createInitializeAccountInstruction(
        tokenAccount1.publicKey,
        mint.publicKey,
        payer.publicKey
    );

    // Создаем второй токен аккаунт
    const createTokenAccount2Ix = SystemProgram.createAccount({
        fromPubkey: payer.publicKey,
        newAccountPubkey: tokenAccount2.publicKey,
        space: getAccountLen([]),
        lamports: await connection.getMinimumBalanceForRentExemption(getAccountLen([])),
        programId: TOKEN_PROGRAM_ID,
    });

    const initializeTokenAccount2Ix = createInitializeAccountInstruction(
        tokenAccount2.publicKey,
        mint.publicKey,
        payer.publicKey
    );

    // Минтим 10 токенов на первый аккаунт
    const mintToIx = createMintToInstruction(
        mint.publicKey,
        tokenAccount1.publicKey,
        payer.publicKey,
        10 * 10**9 // 10 токенов с учетом decimals = 9
    );

    ixs.push(createTokenAccount1Ix);
    ixs.push(initializeTokenAccount1Ix);
    ixs.push(createTokenAccount2Ix);
    ixs.push(initializeTokenAccount2Ix);
    ixs.push(mintToIx);

    const dataAccount = Keypair.generate();

    const createDataAccountIx = SystemProgram.createAccount({
        fromPubkey: payer.publicKey,
        newAccountPubkey: dataAccount.publicKey,
        space: 8,
        lamports: await connection.getMinimumBalanceForRentExemption(8),
        programId: programId,
    });

    ixs.push(createDataAccountIx);

    await signAndSend(connection, ixs, [payer, tokenAccount1, tokenAccount2, dataAccount]);

    ixs = [];

    const accounts = {
        balance: dataAccount.publicKey,
        tokenAccount: tokenAccount2.publicKey
    }

    const setBalanceIx = await setBalance(accounts, programId);
    const compareBalanceIx = await compareBalance(accounts, programId);

    let transferIx = createTransferInstruction(
        tokenAccount1.publicKey, // source
        tokenAccount2.publicKey, // destination
        payer.publicKey,         // owner первого аккаунта
        1 * 10**9               // 1 токен с учетом decimals = 9
    );

    ixs.push(setBalanceIx);
    ixs.push(transferIx);
    ixs.push(compareBalanceIx);

    await signAndSend(connection, ixs, [payer]);

    // ixs = [];

    // transferIx = createTransferInstruction(
    //     tokenAccount2.publicKey, // source
    //     tokenAccount1.publicKey, // destination
    //     payer.publicKey,         // owner первого аккаунта
    //     1 * 10**9               // 1 токен с учетом decimals = 9
    // );

    // ixs.push(setBalanceIx);
    // ixs.push(transferIx);
    // ixs.push(compareBalanceIx);

    // await signAndSend(connection, ixs, [payer]);
}
  
main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });