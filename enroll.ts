import {
    address,
    appendTransactionMessageInstructions,
    assertIsTransactionWithinSizeLimit,
    createKeyPairSignerFromBytes,
    createSolanaRpc,
    createSolanaRpcSubscriptions,
    createTransactionMessage,
    devnet,
    getSignatureFromTransaction,
    pipe,
    sendAndConfirmTransactionFactory,
    setTransactionMessageFeePayerSigner,
    setTransactionMessageLifetimeUsingBlockhash,
    signTransactionMessageWithSigners,
    addSignersToTransactionMessage,
    getProgramDerivedAddress,
    generateKeyPairSigner,
    getAddressEncoder
} from "@solana/kit";

import wallet from "./Turbin3-wallet.json";

import {
    getInitializeInstruction,
    getSubmitTsInstruction,
} from "./clients/js/src/generated/index";

// Important: The initialization and submission instructions are run separately by commenting/uncommenting the relevant sections below

const MPL_CORE_PROGRAM = address("CoREENxT6tW1HoK8ypY1SxRMZTcVPm7R94rH4PZNhX7d");
const PROGRAM_ADDRESS = address("TRBZyQHB3m68FGeVsqTK39Wm4xejadjVhP5MAZaKWDM");
const SYSTEM_PROGRAM = address("11111111111111111111111111111111");
const COLLECTION = address("5ebsp5RChCGK7ssRZMVMufgVZhd2kFbNaotcZ5UvytN2");

async function main() {
    // Importing keypair from the Turbine wallet file
    const keypair = await createKeyPairSignerFromBytes(new Uint8Array(wallet));
    console.log(`Using Turbine wallet address: ${keypair.address}`);

    // Create an rpc connection
    const rpc = createSolanaRpc(devnet("https://api.devnet.solana.com"));
    const rpcSubscriptions = createSolanaRpcSubscriptions(devnet("wss://api.devnet.solana.com"));

    // Fetch latest blockhash
    const { value: latestBlockhash } = await rpc.getLatestBlockhash().send();

    // Create PDA for enrollment account
    const addressEncoder = getAddressEncoder();
    const accountseeds = [Buffer.from("prereqs"), addressEncoder.encode(keypair.address)];
    const [account, _bump] = await getProgramDerivedAddress({
        programAddress: PROGRAM_ADDRESS,
        seeds: accountseeds
    });
    console.log(`Derived account: ${account}`);

    // Create PDA for authority
    const authrityseeds = [Buffer.from("collection"), addressEncoder.encode(COLLECTION)];
    const [authority, _bumpauthority] = await getProgramDerivedAddress({
        programAddress: PROGRAM_ADDRESS,
        seeds: authrityseeds
    });
    console.log(`Derived authority: ${authority}`);

    const mintKeyPair = await generateKeyPairSigner();
    const githubusername = "suhasamaresh";

        // Execute the initialize transaction
        const initializeIx = getInitializeInstruction({
            github: githubusername,
            user: keypair,
            account,
            systemProgram: SYSTEM_PROGRAM
        });

        const transactionMessageInit = pipe(
            createTransactionMessage({ version: 0 }),
            tx => setTransactionMessageFeePayerSigner(keypair, tx),
            tx => setTransactionMessageLifetimeUsingBlockhash(latestBlockhash, tx),
            tx => appendTransactionMessageInstructions([initializeIx], tx)
        );

        const signedTxInit = await signTransactionMessageWithSigners(transactionMessageInit);
        assertIsTransactionWithinSizeLimit(signedTxInit);

    const sendAndConfirmTransaction = sendAndConfirmTransactionFactory({
        rpc,
        rpcSubscriptions
    });

        try {
            const result = await sendAndConfirmTransaction(
                signedTxInit,
                { commitment: 'confirmed', skipPreflight: false }
            );
            console.log(result);
            const signatureInit = getSignatureFromTransaction(signedTxInit);
            console.log(`Success! Check out your TX here:
    https://explorer.solana.com/tx/${signatureInit}?cluster=devnet`);
        } catch (e) {
            console.error(`Oops, something went wrong: ${e}`);
        }

    const { value: latestblockhash2 } = await rpc.getLatestBlockhash().send();
    // Execute the submitTs transaction
    const submitIx = getSubmitTsInstruction({
        user: keypair,
        account,
        mint: mintKeyPair,
        collection: COLLECTION,
        authority,
        mplCoreProgram: MPL_CORE_PROGRAM,
        systemProgram: SYSTEM_PROGRAM
    });
    const transactionMessageSubmit = pipe(
        createTransactionMessage({ version: 0 }),
        tx => setTransactionMessageFeePayerSigner(keypair, tx),
        tx => setTransactionMessageLifetimeUsingBlockhash(latestblockhash2, tx),
        tx => appendTransactionMessageInstructions([submitIx], tx),
        tx => addSignersToTransactionMessage([mintKeyPair], tx) /* Add mint
as additional signer after appending instructions*/
    );
    const signedTxSubmit = await
        signTransactionMessageWithSigners(transactionMessageSubmit);
    assertIsTransactionWithinSizeLimit(signedTxSubmit);
    try {
        await sendAndConfirmTransaction(
            signedTxSubmit,
            { commitment: 'confirmed', skipPreflight: false }
        );
        const signatureSubmit = getSignatureFromTransaction(signedTxSubmit);
        console.log(`Success! Check out your TX here:
https://explorer.solana.com/tx/${signatureSubmit}?cluster=devnet`);

    } catch (e) {
        console.error('Transaction failed:', e);
        if (typeof e === "object" && e !== null && "logs" in e) {
            console.log('Program logs:', (e as any).logs);
        }
    }

}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});