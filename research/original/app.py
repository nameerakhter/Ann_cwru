import streamlit as st
from streamlit_option_menu import option_menu
import time
import pandas as pd
import numpy as np
from io import StringIO
import contextlib
import sys
import os
import scipy
import matplotlib.pyplot as plt
import seaborn as sns
from sklearn.preprocessing import LabelEncoder
from sklearn.exceptions import NotFittedError
from sklearn.model_selection import train_test_split
from sklearn.metrics import confusion_matrix
import tensorflow as tf
from tensorflow.keras import models, layers
from tensorflow.keras.layers import Dense, Conv1D, MaxPooling1D, Flatten,concatenate, GlobalAveragePooling1D,GlobalMaxPooling2D, AveragePooling2D,Input,BatchNormalization
from keras.models import Model
from keras.callbacks import ReduceLROnPlateau
from tensorflow.keras.utils import to_categorical
from sklearn.manifold import TSNE
from sklearn.svm import SVC
from tensorflow.keras.layers import Conv2D, MaxPooling2D, Conv1D,MaxPooling1D, Reshape
import numpy as np
from scipy.stats import kurtosis, skew, entropy
from scipy.signal import find_peaks
from sklearn.preprocessing import MinMaxScaler
from sklearn.neighbors import NeighborhoodComponentsAnalysis
from sklearn.ensemble import RandomForestClassifier

st.set_page_config(page_title="VibraNet: Deep Learning Models for Vibration Signal Analysis", layout="wide")




max_entries_per_file_cwru = 120000
max_entries_per_file_noise_lab = 512000
encoder = LabelEncoder()

def load_cwru_data(files):
    dfs = []
    total_entries = 0
    combined_df = pd.DataFrame()  # Initialize an empty DataFrame to concatenate later
    
    for file in files:
        if file.name.endswith('.mat'):
            mat = scipy.io.loadmat(file)
            
            if 'Normal' in file.name:
                key_name = list(mat.keys())[4]
            else:
                key_name = list(mat.keys())[3]
            
            DE_data = mat.get(key_name)
            fault = np.full((len(DE_data), 1), file.name[:-4])
            
            df_temp = pd.DataFrame({'DE_data': np.ravel(DE_data), 'fault': np.ravel(fault)})
            total_entries += len(df_temp)
            
            dfs.append(df_temp)
            if len(df_temp) <= max_entries_per_file_cwru:
                combined_df = pd.concat([combined_df, df_temp], axis=0)  # Concatenate with combined_df
            else:
                combined_df = pd.concat([combined_df, df_temp.head(max_entries_per_file_cwru)], axis=0)  # Concatenate with combined_df

        else:
            st.warning(f"Ignoring file: {file.name}. Only .mat files are supported for CWRU data.")
    
    return combined_df, dfs, total_entries


def load_noise_lab_data(files):
    combined_df = pd.DataFrame()
    total_entries = 0
    
    for file in files:
        if file.name.endswith('.csv'):
            data = pd.read_csv(file)
            y_axis = data['1'].head(max_entries_per_file_noise_lab)
            fault_type = file.name.split('_')[0]
            y_axis = pd.DataFrame({'1': y_axis, 'fault': fault_type})
            total_entries += len(y_axis)
            combined_df = pd.concat([combined_df, y_axis], ignore_index=True)
        else:
            st.warning(f"Ignoring file: {file.name}. Only .csv files are supported for Noise Lab data.")
    
    return combined_df, total_entries


st.sidebar.title("Data Selection")
data_option = st.sidebar.radio("Select File format you are uploading:", (".mat", ".csv"), horizontal=True)

if data_option == ".mat":
    st.sidebar.write("Caution⚠️: For best results Upload at least three files from CWRU")
    cwru_files = st.sidebar.file_uploader("Upload CWRU Files", accept_multiple_files=True)
    if cwru_files:
        with st.spinner('Uploading files...'):
            time.sleep(5) 
            success_message = st.empty()
            success_message.success('Files uploaded sucessfully!')
            time.sleep(2)  
            success_message.empty()

elif data_option == ".csv":
    st.sidebar.write("Caution⚠️: For best results Upload at least three files from Noise Lab:")
    noise_lab_files = st.sidebar.file_uploader("Upload Noise Lab Files", accept_multiple_files=True)
    if noise_lab_files:
        with st.spinner('Uploading files...'):
            time.sleep(7)  
            success_message = st.empty()
            success_message.success('Files uploaded sucessfully!')
            time.sleep(3) 
            success_message.empty()

# Process uploaded files
# if data_option == ".mat" and cwru_files:
#     combined_df, dfs, total_entries = load_cwru_data(cwru_files)
#     motor_load = st.sidebar.text_input("Enter Motor Load for CWRU Data", '0hp')
#     st.title("Visualise the files you uploaded")
#     expander = st.expander("expand to see plot for individual files", expanded=False)
#     with expander:
#         for i, df_temp in enumerate(dfs):  
#             st.subheader(f"Plot of DE_data for {cwru_files[i].name[:-4]}")
#             fig, ax = plt.subplots()  # create a new figure
#             ax.plot(df_temp['DE_data'])
#             ax.set_xlabel('Index')
#             ax.set_ylabel('DE_data')
#             ax.set_title(f'DE_data for {cwru_files[i].name[:-4]}')
#             # st.pyplot(fig)  
#             st.pyplot(fig, clear_figure=True, use_container_width=True)
    
if data_option == ".mat" and cwru_files:
    combined_df, dfs, total_entries = load_cwru_data(cwru_files)
    motor_load = st.sidebar.text_input("Enter Motor Load for CWRU Data", '0hp')
    st.title("Visualise the files you uploaded 🗃️")
    expander = st.expander("expand to see plot for individual files", expanded=False)
    with expander:
        num_plots = len(dfs)
        max_plots_per_row = 3
        num_rows = -(-num_plots // max_plots_per_row)  # Ceiling division to calculate the number of rows needed
        fig, axes = plt.subplots(num_rows, max_plots_per_row, figsize=(15, 4 * num_rows), constrained_layout=True)  # Adjust figsize
        axes = axes.flatten()  # Flatten the axes array for easy plotting
        
        for i, df_temp in enumerate(dfs):  
            row = i // max_plots_per_row  # Calculate the row index
            col = i % max_plots_per_row  # Calculate the column index
            
            axes[i].plot(df_temp['DE_data'])
            axes[i].set_xlabel('Index')
            axes[i].set_ylabel('DE_data')
            axes[i].set_title(f'DE_data for {cwru_files[i].name[:-4]}')

        # Hide empty subplots
        for j in range(num_plots, num_rows * max_plots_per_row):
            fig.delaxes(axes[j])

        st.pyplot(fig, clear_figure=True, use_container_width=True)




# elif data_option == ".csv" and noise_lab_files:
#     combined_df, total_entries = load_noise_lab_data(noise_lab_files)
#     motor_load = st.sidebar.text_input("Enter Motor Load for Noise Lab Data", '')
    
#     if combined_df.empty:
#         st.warning("No data loaded. Please check your files.")
#     else:
#         st.title("Visualize the files you uploaded")
#         expander = st.expander("Expand to see plot for individual files", expanded=False)
#         with expander:
#             for i, file in enumerate(noise_lab_files):  
#                 if file.name.endswith('.csv'):
#                     st.subheader(f"Plot of Sensor Data for {file.name[:-4]}")
#                     fig, ax = plt.subplots()  # create a new figure
#                     ax.plot(combined_df[combined_df['fault'] == file.name.split('_')[0]]['1'])
#                     ax.set_xlabel('Frequency')
#                     ax.set_ylabel('DE data')
#                     ax.set_title(f'DE Data for {file.name[:-4]}')
#                     # ax.set_xticks(combined_df[combined_df['fault'] == file.name.split('_')[0]]['1'])
#                     st.pyplot(fig)
#                 else:
#                     st.warning(f"Ignoring file: {file.name}. Only .csv files are supported for Noise Lab data.")
        




elif data_option == ".csv" and noise_lab_files:
    combined_df, total_entries = load_noise_lab_data(noise_lab_files)
    motor_load = st.sidebar.text_input("Enter Motor Load for Noise Lab Data", '')
    
    if combined_df.empty:
        st.warning("No data loaded. Please check your files.")
    else:
        st.title("Visualize the files you uploaded 🗃️")
        expander = st.expander("Expand to see plot for individual files", expanded=False)
        with expander:
            num_files = len(noise_lab_files)
            num_plots_per_row = 3
            num_rows = (num_files + num_plots_per_row - 1) // num_plots_per_row
            fig, axes = plt.subplots(num_rows, num_plots_per_row, figsize=(15, num_rows * 5))
            for i, file in enumerate(noise_lab_files):  
                if file.name.endswith('.csv'):
                    row_index = i // num_plots_per_row
                    col_index = i % num_plots_per_row
                    ax = axes[row_index, col_index] if num_rows > 1 else axes[col_index]
                    ax.plot(combined_df[combined_df['fault'] == file.name.split('_')[0]]['1'])
                    ax.set_xlabel('Frequency')
                    ax.set_ylabel('DE data')
                    ax.set_title(f'DE Data for {file.name[:-4]}')
                else:
                    st.warning(f"Ignoring file: {file.name}. Only .csv files are supported for Noise Lab data.")
            plt.tight_layout(pad=3.0)
            st.pyplot(fig)
    


      

try:
    def prepare_data_signal(df, win_len, stride):
        X = []
        Y = []

        for faults in df['fault'].unique():
            df_temp_2 = df[df['fault'] == faults]
            for i in np.arange(0, len(df_temp_2) - (win_len), stride):
                temp = df_temp_2.iloc[i:i + win_len, :-1].values
                X.append(temp)
                Y.append(df_temp_2.iloc[i + win_len, -1])

        X = np.array(X)
        X = X.reshape((X.shape[0], win_len))

        Y = np.array(Y)
        encoder.fit(Y)
        encoded_Y = encoder.transform(Y)
        OHE_Y = to_categorical(encoded_Y)

        return X, OHE_Y, Y
    
    def prepare_data_image(df, win_len, stride):
        X1 = []
        Y = []

        for faults in df['fault'].unique():
            df_temp_2 = df[df['fault'] == faults]
            for i in np.arange(0, len(df_temp_2) - (win_len), stride):
                temp = df_temp_2.iloc[i:i + win_len, :-1].values
                temp = temp.reshape((1, -1))
                # Normalize image
                scaler = MinMaxScaler(feature_range=(0, 1))
                temp_normalized = scaler.fit_transform(temp.T).T
                X1.append(temp_normalized)
                Y.append(df_temp_2.iloc[i + win_len, -1])

        X1 = np.array(X1)
        Y = np.array(Y)

        X1_normalized = X1.reshape((len(X1), 32, 32, 1))


        Y = np.array(Y)
        encoder.fit(Y)
        encoded_Y = encoder.transform(Y)
        OHE_Y = to_categorical(encoded_Y)

        return X1,X1_normalized, OHE_Y, Y


    X, OHE_Y, Y = prepare_data_signal(combined_df, 1024, 512)
    X_train, X_test, y_train, y_test = train_test_split(X, OHE_Y, test_size=0.3, random_state=42, shuffle=True)

    st.write(f'Training Data Shape:{X_train.shape}')
    st.write(f'Testing Data Shape:{X_test.shape}')


    def plot_tsne_before(X, Y):
        X_t_sne = TSNE(n_components=2, learning_rate='auto',verbose=1, perplexity=40, n_iter=300).fit_transform(X)

        tSNEdf = pd.DataFrame(data=X_t_sne, columns=['t-SNE component 1', 't-SNE component 2'])
        tSNEdf['Fault'] = Y

        # Plot the PC-1 and PC-2
        fig, ax = plt.subplots(figsize=(10, 8))
        sns.scatterplot(x=tSNEdf['t-SNE component 1'], y=tSNEdf['t-SNE component 2'], hue='Fault',
                        data=tSNEdf,
                        legend="full",
                        alpha=0.3)
        st.pyplot(fig)

    if 'combined_df' in globals() and len(combined_df) > 0:
        st.title("know more about your data 🥝")
        left, right = st.columns(2)   
        with left:     
            expander = st.expander("expand to see data overview", expanded=False)
            with expander:
                st.write("Data loaded successfully!")
                st.write(f"Total entries selected: {total_entries}")
                st.write(combined_df)
                
                csv_filename = f'{motor_load}.csv'
                combined_df.to_csv(csv_filename, index=False)
                st.write(f"Data saved to {csv_filename}")

        with right:     
            expander = st.expander("Expland to see the plot of combined data here", expanded=False)
            with expander:
                plot_tsne_before(X,Y)
                y_train_labels = np.argmax(y_train, axis=1)



    def inv_Transform_result(y_pred):
        if len(y_pred.shape) > 1:  
            y_pred = y_pred.argmax(axis=1)  
        return encoder.inverse_transform(y_pred)  # Inverse transform the labels



    def plot_tsne(X_train, y_train, encoder, model):
        encoder.fit(y_train_labels) 
        dummy_ann = models.Model(inputs=model.input,outputs=model.layers[-2].output)
        y_viz = dummy_ann.predict(X_train)
        
        X_t_sne = TSNE(n_components=2, learning_rate='auto',verbose=1, perplexity=40, n_iter=300).fit_transform(y_viz)

        tSNEdf = pd.DataFrame(data = X_t_sne, columns = ['T-SNE component 1', 'T-SNE component 2'])

        tSNEdf['Fault']=inv_Transform_result(y_train)


        # Plot the PC-1 and PC-2
        fig, ax = plt.subplots(figsize=(15,8))
        sns.scatterplot(x=tSNEdf['T-SNE component 1'],y=tSNEdf['T-SNE component 2'],hue='Fault',
            data=tSNEdf,
            legend="full",
            alpha=0.3)
        st.pyplot(fig) 

    def plot_accuracy(history):
        # Create Matplotlib figure
        fig, ax = plt.subplots()
        ax.plot(history.history['accuracy'], 'go--')
        ax.plot(history.history['val_accuracy'], 'ro--')
        ax.legend(['accuracy', 'val_accuracy'])
        ax.grid(color='k', linestyle='--', linewidth=0.5)
        ax.set_title('Accuracy Plot')
        
        # Display the Matplotlib figure in Streamlit
        st.pyplot(fig)


    def plot_confusion_matrix(y_true_labels, y_pred_labels, encoder, motor_load):
        # Create confusion matrix
        cm = confusion_matrix(y_true_labels, y_pred_labels, normalize='true')
        
        # Create Matplotlib figure
        fig, ax = plt.subplots(figsize=(10, 8))
        sns.heatmap(cm, annot=True, xticklabels=encoder.classes_, yticklabels=encoder.classes_, cmap=plt.cm.Blues, ax=ax)
        ax.set_title(f'Confusion matrix for {motor_load} motor load ANN')
        ax.yaxis.set_tick_params(rotation=0)
        
        # Display the Matplotlib figure in Streamlit
        st.pyplot(fig)


    def plot_diagonal_values(cm, encoder, motor_load):
        diagonal_values = np.diag(cm)

        # Create Matplotlib figure
        fig, ax = plt.subplots(figsize=(10, 4))
        bars = ax.bar(encoder.classes_, diagonal_values, color='blue')
        ax.set_title(f'Diagonal Values for {motor_load} motor load ANN')
        ax.set_xlabel('Fault Classes')
        ax.set_ylabel('Percentage')

        # Annotations
        for bar, value in zip(bars, diagonal_values):
            ax.text(bar.get_x() + bar.get_width()/2, bar.get_height(), f'{value:.2%}', ha='center', va='bottom', color='red', fontsize=10)
        
        # Display the Matplotlib figure in Streamlit
        st.pyplot(fig)




    def train_ann(X, Y, encoder):
        # Split the data into training and testing sets
        
        np.random.seed(10)
        tf.random.set_seed(10)

        no_classes=len(encoder.classes_)
        # build a model
        model = models.Sequential()
        model.add(Dense(256, input_shape=(X.shape[1],), activation='relu')) 
        model.add(Dense(128, activation='relu'))
        model.add(Dense(no_classes, activation='softmax'))
        model.summary()

        # compile the model
        model.compile(optimizer='adam', 
                    loss='categorical_crossentropy',
                metrics=['accuracy'])
        
        history = model.fit(X_train, y_train,epochs=20, batch_size=16,shuffle=True, 
                        validation_data=(X_test, y_test), verbose=1)  
        return model, history, X_train, X_test, y_train, y_test


    def train_cnn(X, Y, encoder):
        # Split the data into training and testing sets
        X_train, X_test, y_train, y_test = train_test_split(X, Y, test_size=0.3, random_state=42)
        np.random.seed(42)
        tf.random.set_seed(42)

        # data has the shape (number_of_samples, win_len, 1)
        input_shape = (1024, 1)

        cnn_model_1d = models.Sequential()

        # Conv1D layer for 1D convolution
        cnn_model_1d.add(Conv1D(32, kernel_size=3, activation='relu', input_shape=input_shape, padding='same'))
        cnn_model_1d.add(MaxPooling1D(pool_size=2, strides=5, padding='same'))

        # Conv1D layer for 1D convolution
        cnn_model_1d.add(Conv1D(64, kernel_size=3, activation='relu', padding='same'))
        cnn_model_1d.add(MaxPooling1D(pool_size=2, strides=3, padding='same'))

        cnn_model_1d.add(Flatten())
        cnn_model_1d.add(Dense(128, activation='relu'))
        cnn_model_1d.add(Dense(len(encoder.classes_), activation='softmax'))

        cnn_model_1d.summary()


        cnn_model_1d.compile(loss='categorical_crossentropy', optimizer='adam', metrics=['accuracy'])
        batch_size = 100
        epochs = 15
        history_cnn_1d = cnn_model_1d.fit(
            X_train,
            y_train,
            batch_size=batch_size,
            epochs=epochs,
            verbose=1,
            validation_data=(X_test, y_test),
            shuffle=True
        )
        return cnn_model_1d, history_cnn_1d, X_train, X_test, y_train, y_test

    def train_lstm_model(X, Y, encoder):
        np.random.seed(42)

        model = models.Sequential()

        # CNN_1
        model.add(layers.Conv1D(50, kernel_size=20, strides=1, activation='relu', input_shape=(1024, 1))) 
        model.add(layers.Conv1D(30, kernel_size=10, strides=1, activation='relu')) 
        model.add(layers.MaxPooling1D(pool_size=2, strides=1))

        # CNN_2
        model.add(layers.Conv1D(50, kernel_size=6, strides=1, activation='relu'))
        model.add(layers.Conv1D(40, kernel_size=6, strides=1, activation='relu'))
        model.add(layers.MaxPooling1D(pool_size=2, strides=2))

        model.add(layers.Conv1D(30, kernel_size=6, strides=1, activation='relu'))
        model.add(layers.Conv1D(30, kernel_size=6, strides=1, activation='relu'))
        model.add(layers.MaxPooling1D(pool_size=2, strides=2))

        # Reshape output of last convolutional layer to match LSTM input size
        model.add(layers.Reshape((-1, 30)))

        # LSTM
        model.add(layers.LSTM(60, return_sequences=True))
        model.add(layers.LSTM(30))
        # model.add(layers.Dense(30, activation='relu'))
        model.add(layers.Dense(len(encoder.classes_), activation='softmax'))

        # Display model summary
        model.summary()

        # Compile the model
        model.compile(optimizer='adam', loss='categorical_crossentropy', metrics=['accuracy'])

        # Train the model
        history = model.fit(X_train, y_train, epochs=50, batch_size=64, validation_split=0.2, shuffle=True)

        # Evaluate the model on test data
        loss, accuracy = model.evaluate(X_test, y_test)

        return model, history, loss, accuracy
    


    def train_gru_model(X, Y, encoder):
        np.random.seed(42)

        model = models.Sequential()

        # CNN_1
        model.add(layers.Conv1D(50, kernel_size=20, strides=1, activation='relu', input_shape=(1024, 1))) 
        model.add(layers.Conv1D(30, kernel_size=10, strides=1, activation='relu')) 
        model.add(layers.MaxPooling1D(pool_size=2, strides=1))

        # CNN_2
        model.add(layers.Conv1D(50, kernel_size=6, strides=1, activation='relu'))
        model.add(layers.Conv1D(40, kernel_size=6, strides=1, activation='relu'))
        model.add(layers.MaxPooling1D(pool_size=2, strides=2))

        model.add(layers.Conv1D(30, kernel_size=6, strides=1, activation='relu'))
        model.add(layers.Conv1D(30, kernel_size=6, strides=1, activation='relu'))
        model.add(layers.MaxPooling1D(pool_size=2, strides=2))

        # Reshape output of last convolutional layer to match LSTM input size
        model.add(layers.Reshape((-1, 30)))

        # LSTM
        model.add(layers.GRU(60, return_sequences=True))
        model.add(layers.GRU(30))
        # model.add(layers.Dense(30, activation='relu'))
        model.add(layers.Dense(len(encoder.classes_), activation='softmax'))

        # Display model summary
        model.summary()

        # Compile the model
        model.compile(optimizer='adam', loss='categorical_crossentropy', metrics=['accuracy'])

        # Train the model
        history = model.fit(X_train, y_train, epochs=30, batch_size=10, validation_split=0.2, shuffle=True)

        # Evaluate the model on test data
        loss, accuracy = model.evaluate(X_test, y_test)

        return model, history, loss, accuracy
    


    def feature_extract_1d_2d(X_train1d, X_train2d, y_train, X_test1d, X_test2d, y_test, win_len=1024):
        np.random.seed(42)
        tf.random.set_seed(42)

        input_shape_1d = (win_len, 1)
        input_shape_2d = (win_len, 1, 1)

        # 1D CNN model
        cnn_model_1d = models.Sequential([
            Conv1D(32, kernel_size=3, activation='relu', input_shape=input_shape_1d, padding='same'),
            MaxPooling1D(pool_size=2, strides=5, padding='same'),
            Conv1D(64, kernel_size=3, activation='relu', padding='same'),
            MaxPooling1D(pool_size=2, strides=3, padding='same'),
            Flatten(),
            Dense(128, activation='relu')
        ])

        # 2D CNN model
        cnn_model_2d = models.Sequential([
            Conv2D(32, kernel_size=(20, 3), activation='relu', input_shape=input_shape_2d, padding='same'),
            MaxPooling2D((20, 2), strides=(5, 5), padding='same'),
            Conv2D(64, (10, 3), activation='relu', padding='same'),
            MaxPooling2D(pool_size=(10, 2), strides=(3, 3), padding='same'),
            Flatten(),
            Dense(128, activation='relu')
        ])

        # Extract features from both models
        features_1d = cnn_model_1d.predict(X_train)
        features_2d = cnn_model_2d.predict(X_train2d)

        features_1d_test = cnn_model_1d.predict(X_test)
        features_2d_test = cnn_model_2d.predict(X_test2d)

        # Concatenate features
        combined_features = np.concatenate([features_1d, features_2d], axis=1)
        combined_features_test = np.concatenate([features_1d_test, features_2d_test], axis=1)

        # Train SVM on combined features
        svm_model = SVC(kernel='rbf')  
        svm_model.fit(combined_features, y_train)
        predictions = svm_model.predict(combined_features_test)

        # Calculate the accuracy
        accuracy = svm_model.score(combined_features_test, y_test)

        return accuracy, predictions, features_1d, features_2d


    def signal_to_noise(signal):
        signal_power = np.sum(np.square(signal))  
        noise_power = np.sum(np.square(signal - np.mean(signal)))  
        snr = 10 * np.log10(signal_power / noise_power) 
        return snr

    def calculate_features(signal):
        mean = np.mean(signal)
        rms = np.sqrt(np.mean(np.square(signal)))
        std_dev = np.std(signal)
        shape_factor = rms / mean
        kurt = kurtosis(signal)
        skewness = skew(signal)
        peak_amp = np.max(np.abs(signal))
        crest_factor = peak_amp / rms
        impulse_factor = np.max(np.abs(signal)) / np.mean(np.abs(signal))
        snr = signal_to_noise(signal)  
        variance = np.var(signal)
        energy = np.sum(np.square(signal))
        entr = entropy(np.abs(signal))
        margin_factor = np.max(signal) / rms

        return [mean, rms, std_dev, shape_factor, kurt, skewness, peak_amp,
                crest_factor, impulse_factor, snr, variance, energy, entr, margin_factor]

    feature_names = ["Mean", "RMS", "Standard Deviation", "Shape Factor", "Kurtosis",
                 "Skewness", "Peak Amplitude", "Crest Factor", "Impulse Factor",
                 "SNR", "Variance", "Energy", "Entropy", "Margin Factor"]

    def manual_feature_extraction(X_train, X_test, y_train, y_test, calculate_features):
        X_train_features = np.array([calculate_features(sample) for sample in X_train])
        X_test_features = np.array([calculate_features(sample) for sample in X_test])

        # Normalize features
        scaler = MinMaxScaler()
        X_train_normalized = scaler.fit_transform(X_train_features)
        X_test_normalized = scaler.transform(X_test_features)

        # Dimensionality reduction using NCA
        y_train_reshaped = np.argmax(y_train, axis=1)
        nca = NeighborhoodComponentsAnalysis(n_components=6)  
        X_train_reduced = nca.fit_transform(X_train_normalized, y_train_reshaped)
        X_test_reduced = nca.transform(X_test_normalized)

        model = models.Sequential([
            Dense(64, activation='relu', input_shape=(6,)),
            Dense(32, activation='relu'),
            Dense(len(encoder.classes_), activation='softmax') 
        ])

        model.compile(optimizer='adam', loss='categorical_crossentropy', metrics=['accuracy'])
        history = model.fit(X_train_reduced, y_train, epochs=30, batch_size=64, shuffle=True, validation_data=(X_test_reduced, y_test))

        # Evaluate the model
        loss, accuracy = model.evaluate(X_test_reduced, y_test)
        predictions = model.predict(X_test_reduced)


        return accuracy, history, model, predictions, X_train_features
    
    def feature_alignment_vibration(win_len, RF, X_train, y_train, X_test, y_test):
        input_layer = Input(shape=(win_len,1))

        # Implement parallel convolutional layers with different kernel sizes
        conv_1 = Conv1D(filters=64, kernel_size=9, padding='same', activation='relu')(input_layer)
        conv_2 = Conv1D(filters=64, kernel_size=17, padding='same', activation='relu')(input_layer)
        conv_3 = Conv1D(filters=64, kernel_size=33, padding='same', activation='relu')(input_layer)
        conv_4 = Conv1D(filters=64, kernel_size=65, padding='same', activation='relu')(input_layer)

        # Concatenate the output feature maps from all convolutional layers
        concatenated = concatenate([conv_1, conv_2, conv_3, conv_4],axis=-1)
        # Max-pooling layer with calculated RF
        max_pooling = MaxPooling1D(pool_size=int(RF))(concatenated)  

        # Add Global Average Pooling layer
        global_avg_pooling = GlobalAveragePooling1D()(max_pooling)

        dense_layer_2 = Dense(100, activation='relu')(global_avg_pooling)

        output_layer = Dense(len(encoder.classes_), activation='softmax')(dense_layer_2)

        # Define the model
        model = Model(inputs=input_layer, outputs=output_layer)

        # Compile the model
        model.compile(optimizer='adam', loss='categorical_crossentropy', metrics=['accuracy'])

        # Define learning rate reduction callback
        reduce_lr = ReduceLROnPlateau(monitor='val_loss', 
                                    factor=0.1, 
                                    patience=5, 
                                    min_lr=1e-10, 
                                    verbose=1)

        # Train the model
        history = model.fit(X_train, y_train, 
                            epochs=20, 
                            batch_size=32, 
                            validation_split=0.2,
                            callbacks=[reduce_lr])

        # Evaluate the model on test data
        loss, accuracy = model.evaluate(X_test, y_test)

        return model, history, loss, accuracy
    
    def pool_comb_mp(win_len, RF, X_train, y_train, X_test, y_test):
        input_layer = Input(shape=(32, 32, 1))
        branch1 = Conv2D(64, kernel_size=(3, 3), padding='same', activation='relu')(input_layer)
        branch1 = BatchNormalization()(branch1)
        branch1 = MaxPooling2D(pool_size=(5, 5))(branch1)

        branch2 = Conv2D(64, kernel_size=(3, 3), padding='same', activation='relu')(input_layer)
        branch2 = BatchNormalization()(branch2)
        branch2 = MaxPooling2D(pool_size=(5, 5))(branch2)

        branch3 = Conv2D(64, kernel_size=(3, 3), padding='same', activation='relu')(input_layer)
        branch3 = BatchNormalization()(branch3)
        branch3 = MaxPooling2D(pool_size=(5, 5))(branch3)

        branch4 = Conv2D(64, kernel_size=(3, 3), padding='same', activation='relu')(input_layer)
        branch4 = BatchNormalization()(branch4)
        branch4 = MaxPooling2D(pool_size=(5, 5))(branch4)


        merged = concatenate([branch1, branch2, branch3, branch4], axis=-1)
        flatten_layer = Flatten()(merged)

        output_layer = Dense(len(encoder.classes_), activation='softmax')(flatten_layer)  

        model = Model(inputs=input_layer, outputs=output_layer)

        reduce_lr = ReduceLROnPlateau(monitor='val_loss', 
                                    factor=0.1, 
                                    patience=5, 
                                    min_lr=1e-10, 
                                    verbose=1)

        model.compile(optimizer='adam', loss='categorical_crossentropy', metrics=['accuracy'])

        history = model.fit(X_train, y_train, 
                            epochs=60, 
                            batch_size=32, 
                            validation_split=0.2,
                            callbacks=[reduce_lr])

        # Evaluate the model on test data
        loss, accuracy = model.evaluate(X_test, y_test)

        return model, history, loss, accuracy






    st.sidebar.title("Select your Model")
    # st.sidebar.warning('⚠️ Training time for each model depends on the user PC.')
    model_option = st.sidebar.radio("Select Model", ("ANN", "1D CNN", "1D CNN+LSTM", "1D CNN+GRU", "Feature Extraction + SVM", "Manual Feature Extraction", "MSCNN-FA", "CNN using various pooling layers"))

    if model_option == "ANN":
        st.title("ANN model results")
        left, right = st.columns(2)   
        with left:
            expander = st.expander("See Model performance here", expanded=False)
            with expander:
                model, history, X_train, X_test, y_train, y_test = train_ann(X, Y, encoder)
                plot_tsne(X_train, y_train_labels, encoder, model)
                plot_accuracy(history)
                y_pred = model.predict(X_test)
                y_pred_labels = inv_Transform_result(y_pred)
                y_true_labels = inv_Transform_result(y_test)
                plot_confusion_matrix(y_true_labels, y_pred_labels, encoder, motor_load)
                cm = confusion_matrix(y_true_labels, y_pred_labels, normalize='true')
                plot_diagonal_values(cm, encoder, motor_load)
        with right:
            expander = st.expander("know more about your model", expanded=False)
            with expander:
                st.subheader("Model Summary")
                with contextlib.redirect_stdout(StringIO()):
                    model.summary()
                    model_summary_str = sys.stdout.getvalue()
                st.text(model_summary_str)
                st.write('Number of Epochs:', 20)
                st.write('Batch Size:', 16)
                st.text(f'Activation functions: Relu, Softmax(output layer)')
                st.text(f'Optimiser: Adam')
                st.text(f'loss fucntion: categorical_crossentropy')
        


    elif model_option == "1D CNN":
        st.title("1D CNN Model results")
        left, right = st.columns(2)   
        with left:
            expander = st.expander("See Model Performance", expanded=False)
            with expander:
                model, history, X_train, X_test, y_train, y_test = train_cnn(X_train, y_train, encoder)
                
                plot_tsne(X_train, y_train, encoder, model)
                plot_accuracy(history)
                y_pred = model.predict(X_test)
                y_pred_labels = inv_Transform_result(y_pred)
                y_true_labels = inv_Transform_result(y_test)
                plot_confusion_matrix(y_true_labels, y_pred_labels, encoder, motor_load)
                cm = confusion_matrix(y_true_labels, y_pred_labels, normalize='true')
                plot_diagonal_values(cm, encoder, motor_load)
        with right:
            expander = st.expander("know more about your model", expanded=False)
            with expander:
                st.subheader("Model Summary")
                with contextlib.redirect_stdout(StringIO()):
                    model.summary()
                    model_summary_str = sys.stdout.getvalue()
                st.text(model_summary_str)
                st.write('Number of Epochs:', 15)
                st.write('Batch Size:', 100)
                st.text(f'Activation functions: Relu, Softmax(output layer)')
                st.text(f'Optimiser: Adam')
                st.text(f'loss fucntion: categorical_crossentropy')


    elif model_option == "1D CNN+LSTM":
        st.title("1D CNN+LSTM Model results")
        left, right = st.columns(2)   
        with left:
            expander = st.expander("See Results here", expanded=False)
            with expander:
                lstm_model, lstm_history, lstm_loss, lstm_accuracy = train_lstm_model(X_train, y_train, encoder)
                
                plot_tsne(X_train, y_train, encoder, lstm_model)
                plot_accuracy(lstm_history)
                y_pred = lstm_model.predict(X_test)
                y_pred_labels = inv_Transform_result(y_pred)
                y_true_labels = inv_Transform_result(y_test)
                plot_confusion_matrix(y_true_labels, y_pred_labels, encoder, motor_load)
                cm = confusion_matrix(y_true_labels, y_pred_labels, normalize='true')
                plot_diagonal_values(cm, encoder, motor_load)
        with right:
            expander = st.expander("know more about your model", expanded=False)
            with expander:
                st.subheader("Model Summary")
                with contextlib.redirect_stdout(StringIO()):
                    lstm_model.summary()
                    model_summary_str = sys.stdout.getvalue()
                st.text(model_summary_str)
                st.write('Number of Epochs:', 60)
                st.write('Batch Size:', 16)
                st.text(f'Activation functions: Relu, Softmax(output layer)')
                st.text(f'Optimiser: Adam')
                st.text(f'loss fucntion: categorical_crossentropy')

    elif model_option == "1D CNN+GRU":
        st.title("1D CNN+GRU Model results")
        left, right = st.columns(2)   
        with left:
            expander = st.expander("See Results here", expanded=False)
            with expander:
                lstm_model, lstm_history, lstm_loss, lstm_accuracy = train_gru_model(X_train, y_train, encoder)
                
                plot_tsne(X_train, y_train, encoder, lstm_model)
                plot_accuracy(lstm_history)
                y_pred = lstm_model.predict(X_test)
                y_pred_labels = inv_Transform_result(y_pred)
                y_true_labels = inv_Transform_result(y_test)
                plot_confusion_matrix(y_true_labels, y_pred_labels, encoder, motor_load)
                cm = confusion_matrix(y_true_labels, y_pred_labels, normalize='true')
                plot_diagonal_values(cm, encoder, motor_load)
        with right:
            expander = st.expander("know more about your model", expanded=False)
            with expander:
                st.subheader("Model Summary")
                with contextlib.redirect_stdout(StringIO()):
                    lstm_model.summary()
                    model_summary_str = sys.stdout.getvalue()
                st.text(model_summary_str)
                st.write('Number of Epochs:', 30)
                st.write('Batch Size:', 32)
                st.text(f'Activation functions: Relu, Softmax(output layer)')
                st.text(f'Optimiser: Adam')
                st.text(f'loss fucntion: categorical_crossentropy')


    elif model_option == "Feature Extraction + SVM":
        st.title("Combined Feature Extraction using 1D & 2D CNN + SVM")

        X_train2d = X_train.reshape((X_train.shape[0], 1024, 1, 1))
        X_test2d = X_test.reshape((X_test.shape[0], 1024, 1, 1))

        y_train = encoder.inverse_transform(np.argmax(y_train, axis=1))
        y_test = encoder.inverse_transform(np.argmax(y_test, axis=1))
        
        accuracy, predictions, features_1d, features_2d = feature_extract_1d_2d(X_train, X_train2d, y_train, X_test, X_test2d, y_test)
        
        st.text(f"Accuracy: {accuracy*100:.2f}%")
        left, right = st.columns(2)
        with left:
            expander = st.expander("Visualize the features extraceted here", expanded=False)
            with expander:
                X_reshaped = X.reshape((X.shape[0], -1))

                tsne_original = TSNE(n_components=2, random_state=42)
                tsne_embeddings_original = tsne_original.fit_transform(X_reshaped)

                # Plot t-SNE embeddings for original data
                fig, ax = plt.subplots(figsize=(10, 8))
                for label in np.unique(Y):
                    indices = Y == label
                    ax.scatter(tsne_embeddings_original[indices, 0], tsne_embeddings_original[indices, 1], label=label)
                ax.set_title('t-SNE Visualization of Original Data')
                ax.set_xlabel('t-SNE Component 1')
                ax.set_ylabel('t-SNE Component 2')
                ax.legend()

                # Display the plot in Streamlit
                st.pyplot(fig)

                tsne_train = TSNE(n_components=2, random_state=42)
                tsne_embeddings_train = tsne_train.fit_transform(features_1d)
                fig, ax = plt.subplots(figsize=(10, 8))
                for label in np.unique(y_train):
                    indices = y_train == label  
                    ax.scatter(tsne_embeddings_train[indices, 0], tsne_embeddings_train[indices, 1], label=label)
                ax.set_title('t-SNE Visualization after features extracted from 1D CNN')
                ax.set_xlabel('t-SNE Component 1')
                ax.set_ylabel('t-SNE Component 2')
                ax.legend()
                st.pyplot(fig)


                tsne_train = TSNE(n_components=2, random_state=42)
                tsne_embeddings_train = tsne_train.fit_transform(features_2d)

                # Plot t-SNE embeddings for features extracted from 2D CNN
                fig, ax = plt.subplots(figsize=(10, 8))
                for label in np.unique(y_train):
                    indices = y_train == label  
                    ax.scatter(tsne_embeddings_train[indices, 0], tsne_embeddings_train[indices, 1], label=label)
                ax.set_title('t-SNE Visualization after features extracted from 2D CNN')
                ax.set_xlabel('t-SNE Component 1')
                ax.set_ylabel('t-SNE Component 2')
                ax.legend()

                # Display the plot in Streamlit
                st.pyplot(fig)
            with right:
                expander = st.expander("Model Performance", expanded=False)
                with expander:
                    plot_confusion_matrix(y_test, predictions, encoder, motor_load)
                    cm = confusion_matrix(y_test, predictions, normalize='true')
                    plot_diagonal_values(cm, encoder, motor_load)


    elif model_option == "Manual Feature Extraction":
        st.title("Manual Feature Extraction")
        accuracy, history, model, predictions, X_train_features = manual_feature_extraction(X_train, X_test, y_train, y_test, calculate_features)
        st.text(f"Accuracy: {accuracy*100:.2f}%")

        left, right = st.columns(2)
        with left:
            expander = st.expander("See Manually Extracted Features", expanded=False)
            with expander:
                rf_classifier = RandomForestClassifier(n_estimators=100, random_state=42)
                rf_classifier.fit(X_train_features, y_train)

                # Get feature importances
                feature_importances = rf_classifier.feature_importances_

                indices = np.argsort(feature_importances)[::-1]

                st.write("Feature ranking:")
                for f in range(X_train_features.shape[1]):
                    st.write("%d. %s (%f)" % (f + 1, feature_names[indices[f]], feature_importances[indices[f]]))

                fig, ax = plt.subplots(figsize=(10, 6))
                ax.bar(range(X_train_features.shape[1]), feature_importances[indices], color="b", align="center")
                ax.set_title("Feature Importances")
                ax.set_xticks(range(X_train_features.shape[1]))
                ax.set_xticklabels([feature_names[i] for i in indices], rotation=45, ha='right')
                ax.set_xlim([-1, X_train_features.shape[1]])
                ax.set_xlabel("Feature")
                ax.set_ylabel("Importance")

                # Display the plot in Streamlit
                st.pyplot(fig)
        with right:
            expander = st.expander("See Performance here", expanded=False)
            with expander:
                y_test_reshaped = np.argmax(y_test, axis=1)
                y_pred_labels = np.argmax(predictions, axis=1)  # Convert one-hot encoded predictions to categorical labels
                plot_accuracy(history)

                plot_confusion_matrix(y_test_reshaped, y_pred_labels, encoder, motor_load)
                cm = confusion_matrix(y_test_reshaped, y_pred_labels, normalize='true')
                plot_diagonal_values(cm, encoder, motor_load)

    elif model_option == "MSCNN-FA":
        st.title("Multiscale CNN with feature alignment using adaptive Maxpooling")
        model, history, loss, accuracy = feature_alignment_vibration(1024, 5, X_train, y_train, X_test, y_test)
        st.text(f"Accuracy: {accuracy*100:.2f}%")
        left, right = st.columns(2)
        with left:
            expander = st.expander("See Manually Extracted Features", expanded=False)
            with expander:
                plot_accuracy(history)
                y_pred = model.predict(X_test)
                y_pred_labels = inv_Transform_result(y_pred)
                y_true_labels = inv_Transform_result(y_test)
                plot_confusion_matrix(y_true_labels, y_pred_labels, encoder, motor_load)
                cm = confusion_matrix(y_true_labels, y_pred_labels, normalize='true')

        with right:
            expander = st.expander("know more about your model", expanded=False)
            with expander:
                st.subheader("Model Summary")
                with contextlib.redirect_stdout(StringIO()):
                    model.summary()
                    model_summary_str = sys.stdout.getvalue()
                st.text(model_summary_str)
                st.write('Number of Epochs:', 20)
                st.write('Batch Size:', 32)
                st.text(f'Activation functions: Relu, Softmax(output layer)')
                st.text(f'Optimiser:Adam')
                st.write('Learning rate reduced when validation loss hits plateau by a factor of', 0.1)
                st.write('starting LR =',0.001)
                st.text(f'loss fucntion: categorical_crossentropy')

    elif model_option == "CNN using various pooling layers":
        st.title("CNN with varied pooling layer combination")

        X1,X1_normalized, OHE_Y, Y = prepare_data_image(combined_df, 1024, 512)
        X_train, X_test, y_train, y_test = train_test_split(X1_normalized, OHE_Y, test_size=0.3, random_state=42, shuffle=True)

        st.write(f'Training Data reshaped to: {X_train.shape}')
        st.write(f'Testing Data reshaped to: {X_test.shape}')
        # with st.sidebar:
            
        pooling_option = option_menu("Select pooling layer type", ["MaxPooling", "AveragePooling", "GlobalMaxPooling", "GlobalAveragePooling","MaxPooling+ GlobalAveragePooling","MaxPooling + GlobalMaxPooling","AveragePooling +     GlobalAveragePooling","AveragePooling + GlobalMaxPooling", ],icons=["bi-dash-circle","bi-dash-circle","bi-dash-circle","bi-dash-circle","bi-dash-circle","bi-dash-circle","bi-dash-circle", "bi-dash-circle"],menu_icon="bi-layers-fill",default_index=0, orientation="horizontal",styles={"icon": { "font-size": "15px"},},    )

        if pooling_option == "MaxPooling":
                    model, history, loss, accuracy = pool_comb_mp(1024, 5, X_train, y_train, X_test, y_test)
                    st.text(f"Accuracy: {accuracy*100:.2f}%")
                    left, right = st.columns(2)
                    with left:
                        expander = st.expander("See Results here", expanded=False)
                        with expander:
                            plot_accuracy(history)
                            y_pred = model.predict(X_test)
                            y_pred_labels = inv_Transform_result(y_pred)
                            y_true_labels = inv_Transform_result(y_test)
                            plot_confusion_matrix(y_true_labels, y_pred_labels, encoder, motor_load)
                            cm = confusion_matrix(y_true_labels, y_pred_labels, normalize='true')

                    with right:
                        expander = st.expander("know more about your model", expanded=False)
                        with expander:
                            st.subheader("Model Summary")
                            with contextlib.redirect_stdout(StringIO()):
                                model.summary()
                                model_summary_str = sys.stdout.getvalue()
                            st.text(model_summary_str)
                            st.write('Number of Epochs:', 60)
                            st.write('Batch Size:', 32)
                            st.text(f'Activation functions: Relu, Softmax(output layer)')
                            st.text(f'Optimiser:Adam')
                            st.write('Learning rate reduced when validation loss hits plateau by a factor of', 0.1)
                            st.write('starting LR =',0.001)
                            st.text(f'loss fucntion: categorical_crossentropy')










except NameError:
    pass  # Do nothing if df is not defined


# ("Noise Lab Files", ['Normal_NL.csv','Normal_WL.csv', 'B_NL.csv', 'B_WL.csv','IR_NL.csv', 'IR_WL.csv','CF6_NL.csv', 'CF6_WL.csv', 'CF9_NL.csv','OR6_NL.csv', 'OR6_WL.csv', 'OR9_NL.csv', 'OR9_WL.csv' 'CF9_WL.csv'])
    
    # ("CWRU Files", ['Normal 0.mat', 'Normal 1.mat','Normal 2.mat','B007 0.mat', 'B007 1.mat', 'B007 2.mat','OR007@6 0.mat','OR007@6 1.mat','OR007@6 2.mat',  'IR007 0.mat', 'IR007 1.mat', 'IR007 2.mat',])





