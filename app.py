import streamlit as st
import pandas as pd
import numpy as np
import os
import scipy
import matplotlib.pyplot as plt
import seaborn as sns
from sklearn.preprocessing import LabelEncoder
from sklearn.exceptions import NotFittedError
from sklearn.model_selection import train_test_split
from sklearn.metrics import confusion_matrix
import tensorflow as tf
from tensorflow.keras import models
from tensorflow.keras.layers import Dense, Conv1D, MaxPooling1D, Flatten
from tensorflow.keras.utils import to_categorical
from sklearn.manifold import TSNE

max_entries_per_file_cwru = 120000
max_entries_per_file_noise_lab = 512000
encoder= LabelEncoder()


def load_cwru_data(file_names_to_select):
    df = pd.DataFrame(columns=['DE_data', 'fault'])
    total_entries = 0
    
    for file_name in file_names_to_select:
        path = os.path.join("/IITR/Dataset/CWRU", file_name)
    
        mat = scipy.io.loadmat(path)
    
        if file_name == 'Normal 2.mat':
            key_name = list(mat.keys())[4]
        else:
            key_name = list(mat.keys())[3]
        
        DE_data = mat.get(key_name)
        fault = np.full((len(DE_data), 1), file_name[:-4])
    
        df_temp = pd.DataFrame({'DE_data': np.ravel(DE_data), 'fault': np.ravel(fault)})
        total_entries += len(df_temp)
    
        if len(df_temp) <= max_entries_per_file_cwru:
            df = pd.concat([df, df_temp], axis=0)
        else:
            df = pd.concat([df, df_temp.head(max_entries_per_file_cwru)], axis=0)
    
    return df, total_entries

def load_noise_lab_data(file_names_to_select):
    combined_data = pd.DataFrame()
    total_entries = 0
    
    for file_name in file_names_to_select:
        path = os.path.join("/IITR/Dataset/Noise_Lab", file_name)
        data = pd.read_csv(path)
        
        y_axis = data['1'].head(max_entries_per_file_noise_lab)
        
        # Create 'fault' column based on file name
        fault_type = file_name.split('_')[0]
        y_axis = pd.DataFrame({'1': y_axis, 'fault': fault_type})
        total_entries += len(y_axis)
        
        combined_data = pd.concat([combined_data, y_axis], ignore_index=True)
    
    return combined_data, total_entries

st.sidebar.title("Data Selection")

data_option = st.sidebar.radio("Select Data Source", ("CWRU", "Noise Lab"))

if data_option == "CWRU":
    st.sidebar.write("Select at least three files from CWRU:")
    cwru_files = st.sidebar.multiselect("CWRU Files", ['Normal 0.mat', 'Normal 1.mat','Normal 2.mat','B007 0.mat', 'B007 1.mat', 'B007 2.mat','OR007@6 0.mat','OR007@6 1.mat','OR007@6 2.mat',  'IR007 0.mat', 'IR007 1.mat', 'IR007 2.mat',])
    if len(cwru_files) < 3:
        st.sidebar.warning("Please select at least three files from CWRU.")
    else:
        # st.sidebar.write("Selected files:")
        # st.sidebar.write(cwru_files)
        df, total_entries = load_cwru_data(cwru_files)
        motor_load = st.sidebar.text_input("Enter Motor Load for CWRU Data", '0hp')
elif data_option == "Noise Lab":
    st.sidebar.write("Select at least three files from Noise Lab:")
    noise_lab_files = st.sidebar.multiselect("Noise Lab Files", ['Normal_NL.csv','Normal_WL.csv', 'B_NL.csv', 'B_WL.csv','IR_NL.csv', 'IR_WL.csv','CF6_NL.csv', 'CF6_WL.csv', 'CF9_NL.csv','OR6_NL.csv', 'OR6_WL.csv', 'OR9_NL.csv', 'OR9_WL.csv', 'CF9_WL.csv'])
    
    if len(noise_lab_files) < 3:
        st.sidebar.warning("Please select at least three files from Noise Lab.")
    else:
        # st.sidebar.write("Selected files:")
        # st.sidebar.write(noise_lab_files)
        df, total_entries = load_noise_lab_data(noise_lab_files)
        motor_load = st.sidebar.text_input("Enter Motor Load for Noise Lab Data", '')



if len(df) > 0:
    st.title("Data Overview")
    st.write("Data loaded successfully!")
    st.write(f"Total entries selected: {total_entries}")
    st.write(df)
    
    csv_filename = f'{motor_load}.csv'
    df.to_csv(csv_filename, index=False)
    st.write(f"Data saved to {csv_filename}")
    

encoder = LabelEncoder()

def prepare_data(df, win_len, stride):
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

X, OHE_Y, Y = prepare_data(df, 1024, 512)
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

# def plot_tsne_before(X, Y):
#     X_t_sne = TSNE(n_components=2, learning_rate='auto', verbose=1, perplexity=40, n_iter=300).fit_transform(X)

#     tSNEdf = pd.DataFrame(data=X_t_sne, columns=['t-SNE component 1', 't-SNE component 2'])
#     tSNEdf['Fault'] = Y

#     # Plot the PC-1 and PC-2
#     fig, ax = plt.subplots(figsize=(10, 8))
#     sns.scatterplot(x=tSNEdf['t-SNE component 1'], y=tSNEdf['t-SNE component 2'], hue='Fault',
#                     data=tSNEdf,
#                     legend="full",
#                     alpha=0.3)
#     return fig

# plot_tsne_before(X, encoder.inverse_transform(np.argmax(OHE_Y, axis=1)))
# plot_tsne_before(X, Y)


def inv_Transform_result(y_pred):
    if len(y_pred.shape) > 1:  # Check if y_pred is multi-dimensional
        y_pred = y_pred.argmax(axis=1)  # Compute argmax along axis 1
    return encoder.inverse_transform(y_pred)  # Inverse transform the labels


# def inv_Transform_result(y_pred):    
#     encoder= LabelEncoder()
#     y_pred = y_pred.argmax(axis=1)
#     y_pred = encoder.inverse_transform(y_pred)
#     return y_pred

y_train_labels = np.argmax(y_train, axis=1)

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

# def plot_tsne_after(X_train, y_train_labels, encoder, model):
#     encoder.fit(y_train_labels) 
#     dummy_ann = models.Model(inputs=model.input, outputs=model.layers[-2].output)
#     y_viz = dummy_ann.predict(X_train)
    
#     X_t_sne = TSNE(n_components=2, learning_rate='auto', verbose=1, perplexity=40, n_iter=300).fit_transform(y_viz)

#     tSNEdf = pd.DataFrame(data=X_t_sne, columns=['T-SNE component 1', 'T-SNE component 2'])
#     tSNEdf['Fault'] = inv_Transform_result(encoder, y_train_labels)

#     # Plot the PC-1 and PC-2
#     fig, ax = plt.subplots(figsize=(15, 8))
#     sns.scatterplot(x=tSNEdf['T-SNE component 1'], y=tSNEdf['T-SNE component 2'], hue='Fault',
#                     data=tSNEdf,
#                     legend="full",
#                     alpha=0.3)
#     return fig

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


# def train_cnn(X, Y, encoder):
#     # Split the data into training and testing sets
#     X_train, X_test, y_train, y_test = train_test_split(X, Y, test_size=0.3, random_state=42)
#     np.random.seed(42)
#     tf.random.set_seed(42)

#     # data has the shape (number_of_samples, win_len, 1)
#     input_shape = (1024, 1)

#     cnn_model_1d = models.Sequential()

#     # Conv1D layer for 1D convolution
#     cnn_model_1d.add(Conv1D(32, kernel_size=3, activation='relu', input_shape=input_shape, padding='same'))
#     cnn_model_1d.add(MaxPooling1D(pool_size=2, strides=5, padding='same'))

#     # Conv1D layer for 1D convolution
#     cnn_model_1d.add(Conv1D(64, kernel_size=3, activation='relu', padding='same'))
#     cnn_model_1d.add(MaxPooling1D(pool_size=2, strides=3, padding='same'))

#     cnn_model_1d.add(Flatten())
#     cnn_model_1d.add(Dense(128, activation='relu'))
#     cnn_model_1d.add(Dense(len(encoder.classes_), activation='softmax'))

#     cnn_model_1d.summary()

#     cnn_model_1d.compile(loss='categorical_crossentropy', optimizer='adam', metrics=['accuracy'])
#     batch_size = 100
#     epochs = 15
#     history_cnn_1d = cnn_model_1d.fit(
#         X_train,
#         y_train,
#         batch_size=batch_size,
#         epochs=epochs,
#         verbose=1,
#         validation_data=(X_test, y_test),
#         shuffle=True
#     )

#     return cnn_model_1d, history_cnn_1d, X_train, X_test, y_train, y_test


st.sidebar.title("Model Selection")
model_option = st.sidebar.radio("Select Model", ("ANN", "1D CNN"))

if model_option == "ANN":
    st.title("ANN model results")
    
    model, history, X_train, X_test, y_train, y_test = train_ann(X, Y, encoder)
    plot_tsne(X_train, y_train_labels, encoder, model)
    plot_accuracy(history)
    y_pred = model.predict(X_test)
    y_pred_labels = inv_Transform_result(y_pred)
    y_true_labels = inv_Transform_result(y_test)
    plot_confusion_matrix(y_true_labels, y_pred_labels, encoder, motor_load)
    cm = confusion_matrix(y_true_labels, y_pred_labels, normalize='true')
    plot_diagonal_values(cm, encoder, motor_load)
    


# elif model_option == "1D CNN":
#     st.write("You selected 1D CNN model.")
    
#     model, history, X_train, X_test, y_train, y_test = train_cnn(X, Y, encoder)
    
#     plot_tsne(X_train, y_train, encoder, model)
#     plot_accuracy(history)
#     y_pred = model.predict(X_test)
#     y_pred_labels = inv_Transform_result(y_pred)
#     y_true_labels = inv_Transform_result(y_test)
#     plot_confusion_matrix(y_true_labels, y_pred_labels, encoder, motor_load)
#     cm = confusion_matrix(y_true_labels, y_pred_labels, normalize='true')
#     plot_diagonal_values(cm, encoder, motor_load)








# ("Noise Lab Files", ['Normal_NL.csv','Normal_WL.csv', 'B_NL.csv', 'B_WL.csv','IR_NL.csv', 'IR_WL.csv','CF6_NL.csv', 'CF6_WL.csv', 'CF9_NL.csv','OR6_NL.csv', 'OR6_WL.csv', 'OR9_NL.csv', 'OR9_WL.csv' 'CF9_WL.csv'])
    
    # ("CWRU Files", ['Normal 0.mat', 'Normal 1.mat','Normal 2.mat','B007 0.mat', 'B007 1.mat', 'B007 2.mat','OR007@6 0.mat','OR007@6 1.mat','OR007@6 2.mat',  'IR007 0.mat', 'IR007 1.mat', 'IR007 2.mat',])