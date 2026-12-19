from app.agents.automation_agent.agent import (
    create_folder,
    create_text_file,
    list_files,
    check_file_exists
)


if __name__ == "__main__":

    print("\nPromptPilot Automation Agent")
    print("=" * 50)

    try:
        # Test 1: Create folder
        result = create_folder(
            directory="outputs",
            folder_name="automation_test"
        )

        print("\n1. Folder Creation:")
        print(result)

        # Test 2: Create text file
        result = create_text_file(
            directory="outputs",
            file_name="automation_test.txt",
            content="Welcome to PromptPilot Automation Agent!"
        )

        print("\n2. Text File Creation:")
        print(result)

        # Test 3: List files
        files = list_files("outputs")

        print("\n3. Files in Outputs Directory:")
        for file in files:
            print("-", file)

        # Test 4: Check file existence
        exists = check_file_exists(
            directory="outputs",
            file_name="automation_test.txt"
        )

        print("\n4. File Existence Check:")
        print("File exists:", exists)

        print("\nAll automation tests completed successfully!")

    except Exception as error:
        print(f"\nAutomation Agent Error: {error}")